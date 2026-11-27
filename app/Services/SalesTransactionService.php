<?php

namespace App\Services;

use App\Models\Product;
use App\Models\SalesCreditNote;
use App\Models\SalesPayment;
use App\Models\SalesTransaction;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SalesTransactionService
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function createDraft(array $data, User $actor): SalesTransaction
    {
        return DB::transaction(function () use ($data, $actor) {
            $transaction = new SalesTransaction($this->headerData($data));
            $transaction->entered_by = $actor->id;
            $transaction->status = 'draft';
            $transaction->fulfillment_status = 'pending';
            $transaction->currency = 'IDR';
            $transaction->save();
            $transaction->transaction_number = sprintf(
                'RJP-%s-%06d',
                Carbon::parse($transaction->order_date)->format('Ym'),
                $transaction->id,
            );
            $transaction->save();

            $this->replaceDetails($transaction, $data);
            $this->audit($transaction, $actor, 'draft_created', null, $this->summary($transaction));

            return $transaction;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateDraft(SalesTransaction $transaction, array $data, User $actor): SalesTransaction
    {
        return DB::transaction(function () use ($transaction, $data, $actor) {
            $locked = SalesTransaction::query()->lockForUpdate()->findOrFail($transaction->id);
            $this->requireDraft($locked);
            $before = $this->auditSnapshot($locked);

            $locked->fill($this->headerData($data));
            $locked->save();
            $this->replaceDetails($locked, $data);
            $this->audit($locked, $actor, 'draft_updated', $before, $this->auditSnapshot($locked));

            return $locked->fresh(['items', 'taxComponents']);
        });
    }

    public function confirm(SalesTransaction $transaction, User $actor): SalesTransaction
    {
        return DB::transaction(function () use ($transaction, $actor) {
            $locked = SalesTransaction::query()->lockForUpdate()->findOrFail($transaction->id);
            $this->requireDraft($locked);
            if ($locked->items()->count() === 0 || $locked->grand_total <= 0) {
                throw ValidationException::withMessages(['items' => 'Transaksi harus memiliki item dan nilai total lebih dari nol.']);
            }

            $before = $this->summary($locked);
            $locked->status = 'confirmed';
            $locked->confirmed_at = now();
            if (! $locked->due_date && $locked->payment_term_days > 0) {
                $locked->due_date = Carbon::parse($locked->invoice_date ?: $locked->order_date)
                    ->addDays($locked->payment_term_days)
                    ->toDateString();
            }
            $locked->save();
            $this->audit($locked, $actor, 'confirmed', $before, $this->summary($locked));

            return $locked;
        });
    }

    public function cancel(SalesTransaction $transaction, string $reason, User $actor): SalesTransaction
    {
        return DB::transaction(function () use ($transaction, $reason, $actor) {
            $locked = SalesTransaction::query()->lockForUpdate()->findOrFail($transaction->id);
            if (! in_array($locked->status, ['draft', 'confirmed'], true)) {
                throw ValidationException::withMessages(['status' => 'Status transaksi ini tidak dapat dibatalkan.']);
            }
            if ($locked->payments()->exists() || $locked->creditNotes()->exists()) {
                throw ValidationException::withMessages(['status' => 'Transaksi dengan pembayaran atau nota kredit harus dikoreksi melalui dokumen pembalik.']);
            }

            $before = $this->summary($locked);
            $locked->status = 'cancelled';
            $locked->void_reason = $reason;
            $locked->save();
            $this->audit($locked, $actor, 'cancelled', $before, $this->summary($locked), $reason);

            return $locked;
        });
    }

    public function updateFulfillment(SalesTransaction $transaction, string $status, User $actor): SalesTransaction
    {
        return DB::transaction(function () use ($transaction, $status, $actor) {
            $locked = SalesTransaction::query()->lockForUpdate()->findOrFail($transaction->id);
            if (! in_array($locked->status, ['confirmed', 'partially_paid', 'paid'], true)) {
                throw ValidationException::withMessages(['status' => 'Status pemenuhan hanya dapat diubah pada transaksi aktif.']);
            }

            $before = ['fulfillment_status' => $locked->fulfillment_status];
            $locked->fulfillment_status = $status;
            $locked->save();
            $this->audit($locked, $actor, 'fulfillment_updated', $before, ['fulfillment_status' => $status]);

            return $locked;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function recordPayment(SalesTransaction $transaction, array $data, User $actor): SalesPayment
    {
        return DB::transaction(function () use ($transaction, $data, $actor) {
            $locked = SalesTransaction::query()->lockForUpdate()->findOrFail($transaction->id);
            $existing = SalesPayment::query()->where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) {
                if ($existing->sales_transaction_id !== $locked->id) {
                    throw ValidationException::withMessages(['idempotency_key' => 'Kunci permintaan sudah digunakan. Muat ulang halaman dan coba kembali.']);
                }

                return $existing;
            }
            if (! in_array($locked->status, ['confirmed', 'partially_paid', 'paid'], true)) {
                throw ValidationException::withMessages(['payment' => 'Pembayaran hanya dapat dicatat pada transaksi yang sudah dikonfirmasi.']);
            }

            $reservedBalance = $locked->grand_total - $locked->creditsTotal() - $locked->paymentsTotal();
            if ($data['amount'] > $reservedBalance) {
                throw ValidationException::withMessages(['amount' => 'Pembayaran melebihi saldo yang masih dapat ditagihkan. Catat koreksi/nota kredit terlebih dahulu bila diperlukan.']);
            }

            $payment = $locked->payments()->create([
                'idempotency_key' => $data['idempotency_key'],
                'payment_date' => $data['payment_date'],
                'amount' => $data['amount'],
                'method' => $data['method'],
                'reference_number' => $data['reference_number'] ?? null,
                'cash_account' => $data['cash_account'] ?? null,
                'is_verified' => (bool) ($data['is_verified'] ?? false),
                'verified_by' => ($data['is_verified'] ?? false) ? $actor->id : null,
                'verified_at' => ($data['is_verified'] ?? false) ? now() : null,
                'recorded_by' => $actor->id,
            ]);
            $payment->payment_number = sprintf('PAY-%06d', $payment->id);
            $payment->save();
            $this->refreshPaymentStatus($locked);
            $this->audit($locked, $actor, 'payment_recorded', null, [
                'payment_number' => $payment->payment_number,
                'payment_date' => $payment->payment_date?->format('Y-m-d'),
                'amount' => $payment->amount,
                'method' => $payment->method,
                'reference_number' => $payment->reference_number,
                'cash_account' => $payment->cash_account,
                'verified' => $payment->is_verified,
            ]);

            return $payment;
        });
    }

    public function verifyPayment(SalesPayment $payment, User $actor): SalesPayment
    {
        return DB::transaction(function () use ($payment, $actor) {
            $lockedPayment = SalesPayment::query()->lockForUpdate()->findOrFail($payment->id);
            $transaction = SalesTransaction::query()->lockForUpdate()->findOrFail($lockedPayment->sales_transaction_id);
            if (! $lockedPayment->is_verified) {
                $lockedPayment->is_verified = true;
                $lockedPayment->verified_by = $actor->id;
                $lockedPayment->verified_at = now();
                $lockedPayment->save();
                $this->refreshPaymentStatus($transaction);
                $this->audit($transaction, $actor, 'payment_verified', ['payment_number' => $lockedPayment->payment_number, 'verified' => false], [
                    'payment_number' => $lockedPayment->payment_number,
                    'verified' => true,
                ]);
            }

            return $lockedPayment;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function recordCredit(SalesTransaction $transaction, array $data, User $actor): SalesCreditNote
    {
        return DB::transaction(function () use ($transaction, $data, $actor) {
            $locked = SalesTransaction::query()->lockForUpdate()->findOrFail($transaction->id);
            $existing = SalesCreditNote::query()->where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) {
                if ($existing->sales_transaction_id !== $locked->id) {
                    throw ValidationException::withMessages(['idempotency_key' => 'Kunci permintaan sudah digunakan. Muat ulang halaman dan coba kembali.']);
                }

                return $existing;
            }
            if (! in_array($locked->status, ['confirmed', 'partially_paid', 'paid'], true)) {
                throw ValidationException::withMessages(['credit' => 'Nota kredit hanya dapat dibuat untuk transaksi yang sudah dikonfirmasi.']);
            }

            $available = $locked->grand_total - $locked->creditsTotal();
            if ($data['amount'] > $available) {
                throw ValidationException::withMessages(['amount' => 'Nilai nota kredit melebihi nilai tagihan yang tersisa.']);
            }

            $credit = $locked->creditNotes()->create([
                'idempotency_key' => $data['idempotency_key'],
                'type' => $data['type'],
                'credit_date' => $data['credit_date'],
                'amount' => $data['amount'],
                'reason' => $data['reason'],
                'created_by' => $actor->id,
            ]);
            $credit->credit_number = sprintf('CN-%06d', $credit->id);
            $credit->save();
            if ($locked->creditsTotal() >= $locked->grand_total) {
                $locked->status = 'returned';
                $locked->save();
            } else {
                $this->refreshPaymentStatus($locked);
            }
            $this->audit($locked, $actor, 'credit_note_issued', null, [
                'credit_number' => $credit->credit_number,
                'credit_date' => $credit->credit_date?->format('Y-m-d'),
                'amount' => $credit->amount,
                'type' => $credit->type,
                'reason' => $credit->reason,
            ], $credit->reason);

            return $credit;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function headerData(array $data): array
    {
        return [
            'order_date' => $data['order_date'],
            'invoice_date' => $data['invoice_date'] ?? null,
            'channel' => $data['channel'],
            'customer_name' => $data['customer_name'],
            'customer_type' => $data['customer_type'],
            'customer_contact' => $data['customer_contact'] ?? null,
            'customer_address' => $data['customer_address'] ?? null,
            'document_number' => $data['document_number'] ?? null,
            'external_order_number' => $data['external_order_number'] ?? null,
            'external_reference_url' => $data['external_reference_url'] ?? null,
            'notes' => $data['notes'] ?? null,
            'currency' => 'IDR',
            'payment_term_days' => $data['payment_term_days'] ?? 0,
            'due_date' => $data['due_date'] ?? null,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function replaceDetails(SalesTransaction $transaction, array $data): void
    {
        $transaction->items()->delete();
        $transaction->taxComponents()->delete();

        $rows = [];
        foreach ($data['items'] as $item) {
            $product = ! empty($item['product_id'])
                ? Product::query()->findOrFail($item['product_id'])
                : null;
            $quantityMilli = $this->quantityToMilli($item['quantity']);
            $lineSubtotal = intdiv($quantityMilli * (int) $item['unit_price'] + 500, 1000);
            $rows[] = [
                'product_id' => $product?->id,
                'sku' => $item['sku'] ?? null,
                'product_name' => $product?->name ?? $item['product_name'],
                'brand' => $product?->brand ?? ($item['brand'] ?? null),
                'model' => $product?->model ?? ($item['model'] ?? null),
                'quantity' => number_format($quantityMilli / 1000, 3, '.', ''),
                'unit' => $item['unit'],
                'unit_price' => (int) $item['unit_price'],
                'line_subtotal' => $lineSubtotal,
                'line_discount' => (int) ($item['line_discount'] ?? 0),
                'cost_unit_price' => isset($item['cost_unit_price']) && $item['cost_unit_price'] !== ''
                    ? (int) $item['cost_unit_price']
                    : null,
            ];
        }

        $subtotal = array_sum(array_column($rows, 'line_subtotal'));
        $lineDiscountTotal = array_sum(array_column($rows, 'line_discount'));
        $transactionDiscount = (int) ($data['transaction_discount'] ?? 0);
        $extraCharges = (int) ($data['extra_charges'] ?? 0);
        if ($lineDiscountTotal + $transactionDiscount > $subtotal) {
            throw ValidationException::withMessages(['transaction_discount' => 'Total diskon tidak boleh melebihi subtotal item.']);
        }

        $netWeights = array_map(fn ($row) => $row['line_subtotal'] - $row['line_discount'], $rows);
        $discountAllocations = $this->allocate($transactionDiscount, $netWeights);
        $chargeAllocations = $this->allocate($extraCharges, $netWeights);
        $taxableBases = [];
        foreach ($rows as $index => &$row) {
            $row['transaction_discount_allocated'] = $discountAllocations[$index];
            $row['extra_charge_allocated'] = $chargeAllocations[$index];
            $row['taxable_base'] = $row['line_subtotal'] - $row['line_discount']
                - $discountAllocations[$index] + $chargeAllocations[$index];
            $taxableBases[] = $row['taxable_base'];
        }
        unset($row);

        $taxBase = array_sum($taxableBases);
        $taxes = $data['tax_components'] ?? [];
        $taxTotal = array_sum(array_map(fn ($tax) => (int) $tax['amount'], $taxes));
        $taxAllocations = $this->allocate($taxTotal, $taxableBases);
        $costTotal = 0;
        $costComplete = true;

        foreach ($rows as $index => &$row) {
            $row['tax_allocated'] = $taxAllocations[$index];
            $row['line_total'] = $row['taxable_base'] + $row['tax_allocated'];
            if ($row['cost_unit_price'] === null) {
                $costComplete = false;
            } else {
                $costTotal += intdiv($this->quantityToMilli($row['quantity']) * $row['cost_unit_price'] + 500, 1000);
            }
            $transaction->items()->create($row);
        }
        unset($row);

        foreach ($taxes as $tax) {
            $rate = isset($tax['rate_percent']) && $tax['rate_percent'] !== ''
                ? (int) round((float) $tax['rate_percent'] * 100)
                : null;
            $transaction->taxComponents()->create([
                'name' => $tax['name'],
                'rate_basis_points' => $rate,
                'tax_base' => $taxBase,
                'amount' => (int) $tax['amount'],
            ]);
        }

        $transaction->subtotal = $subtotal;
        $transaction->line_discount_total = $lineDiscountTotal;
        $transaction->discount_total = $transactionDiscount;
        $transaction->extra_charge_total = $extraCharges;
        $transaction->tax_total = $taxTotal;
        $transaction->grand_total = $subtotal - $lineDiscountTotal - $transactionDiscount
            + $extraCharges + $taxTotal;
        $transaction->cost_total = $costTotal;
        $transaction->cost_complete = $costComplete;
        $transaction->save();
    }

    /**
     * @param  array<int, int>  $weights
     * @return array<int, int>
     */
    private function allocate(int $amount, array $weights): array
    {
        $totalWeight = array_sum($weights);
        $allocation = array_fill(0, count($weights), 0);
        if ($amount === 0 || $weights === []) {
            return $allocation;
        }
        if ($totalWeight <= 0) {
            $totalWeight = count($weights);
            $weights = array_fill(0, count($weights), 1);
        }

        $remaining = $amount;
        $last = array_key_last($weights);
        foreach ($weights as $index => $weight) {
            $share = $index === $last
                ? $remaining
                : (int) round($amount * $weight / $totalWeight, 0, PHP_ROUND_HALF_UP);
            $share = min($share, $remaining);
            $allocation[$index] = $share;
            $remaining -= $share;
        }

        return $allocation;
    }

    private function quantityToMilli(string|int|float $quantity): int
    {
        $parts = explode('.', (string) $quantity, 2);
        $fraction = str_pad(substr($parts[1] ?? '', 0, 3), 3, '0');

        return ((int) $parts[0] * 1000) + (int) $fraction;
    }

    private function refreshPaymentStatus(SalesTransaction $transaction): void
    {
        if (in_array($transaction->status, ['cancelled', 'returned', 'draft'], true)) {
            return;
        }
        $netDue = max($transaction->grand_total - $transaction->creditsTotal(), 0);
        $verified = $transaction->verifiedPaymentsTotal();
        $transaction->status = $verified >= $netDue ? 'paid' : ($verified > 0 ? 'partially_paid' : 'confirmed');
        $transaction->save();
    }

    private function requireDraft(SalesTransaction $transaction): void
    {
        if ($transaction->status !== 'draft') {
            throw ValidationException::withMessages(['status' => 'Hanya transaksi berstatus draft yang dapat diubah atau dikonfirmasi.']);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function summary(SalesTransaction $transaction): array
    {
        return [
            'transaction_number' => $transaction->transaction_number,
            'status' => $transaction->status,
            'channel' => $transaction->channel,
            'customer_name' => $transaction->customer_name,
            'grand_total' => $transaction->grand_total,
            'cost_total' => $transaction->cost_total,
            'cost_complete' => $transaction->cost_complete,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function auditSnapshot(SalesTransaction $transaction): array
    {
        return [
            'header' => $transaction->only([
                'order_date',
                'invoice_date',
                'channel',
                'customer_name',
                'customer_type',
                'customer_contact',
                'customer_address',
                'document_number',
                'external_order_number',
                'external_reference_url',
                'notes',
                'payment_term_days',
                'due_date',
                'subtotal',
                'line_discount_total',
                'discount_total',
                'extra_charge_total',
                'tax_total',
                'grand_total',
                'cost_total',
                'cost_complete',
            ]),
            'items' => $transaction->items()->orderBy('id')->get([
                'product_id',
                'sku',
                'product_name',
                'brand',
                'model',
                'quantity',
                'unit',
                'unit_price',
                'line_discount',
                'transaction_discount_allocated',
                'extra_charge_allocated',
                'taxable_base',
                'tax_allocated',
                'line_total',
                'cost_unit_price',
            ])->toArray(),
            'tax_components' => $transaction->taxComponents()->orderBy('id')->get([
                'name',
                'rate_basis_points',
                'tax_base',
                'amount',
            ])->toArray(),
        ];
    }

    /**
     * @param  array<string, mixed>|null  $before
     * @param  array<string, mixed>|null  $after
     */
    private function audit(
        SalesTransaction $transaction,
        User $actor,
        string $action,
        ?array $before,
        ?array $after,
        ?string $reason = null,
    ): void {
        $transaction->auditEvents()->create([
            'actor_id' => $actor->id,
            'action' => $action,
            'before_data' => $before,
            'after_data' => $after,
            'reason' => $reason,
        ]);
    }
}
