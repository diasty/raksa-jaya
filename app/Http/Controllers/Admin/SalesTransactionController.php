<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\SalesCreditNote;
use App\Models\SalesPayment;
use App\Models\SalesTransaction;
use App\Services\SalesTransactionService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SalesTransactionController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('viewAny', SalesTransaction::class);
        $filters = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'customer' => ['nullable', 'string', 'max:150'],
            'status' => ['nullable', 'in:draft,confirmed,partially_paid,paid,cancelled,returned'],
            'channel' => ['nullable', 'in:manual,ekatalog'],
            'credit_type' => ['nullable', 'in:return,correction'],
            'q' => ['nullable', 'string', 'max:150'],
        ]);
        $query = $this->filteredQuery($filters);
        $metricsQuery = clone $query;
        $stats = [
            'orders' => (clone $metricsQuery)->count(),
            'value' => (int) (clone $metricsQuery)
                ->whereNotIn('status', ['draft', 'cancelled'])
                ->sum(DB::raw('grand_total - (SELECT COALESCE(SUM(amount), 0) FROM sales_credit_notes WHERE sales_credit_notes.sales_transaction_id = sales_transactions.id)')),
            'received' => (int) (clone $metricsQuery)->sum(DB::raw('(SELECT COALESCE(SUM(amount), 0) FROM sales_payments WHERE sales_payments.sales_transaction_id = sales_transactions.id AND sales_payments.is_verified = 1)')),
            'receivable' => (int) (clone $metricsQuery)->whereNotIn('status', ['draft', 'cancelled'])
                ->sum(DB::raw('GREATEST(grand_total - (SELECT COALESCE(SUM(amount), 0) FROM sales_credit_notes WHERE sales_credit_notes.sales_transaction_id = sales_transactions.id) - (SELECT COALESCE(SUM(amount), 0) FROM sales_payments WHERE sales_payments.sales_transaction_id = sales_transactions.id AND sales_payments.is_verified = 1), 0)')),
            'incomplete' => (int) (clone $metricsQuery)
                ->where(fn (Builder $builder) => $builder->where('status', 'draft')->orWhere('cost_complete', false))
                ->count(),
        ];

        return Inertia::render('Admin/Sales/Index', [
            'transactions' => $query
                ->with('enteredBy:id,name')
                ->withSum(['payments as verified_payments_sum' => fn ($payments) => $payments->where('is_verified', true)], 'amount')
                ->withSum('creditNotes as credits_sum', 'amount')
                ->latest('order_date')
                ->latest('id')
                ->paginate(15)
                ->withQueryString()
                ->through(fn (SalesTransaction $transaction) => [
                    'id' => $transaction->id,
                    'transaction_number' => $transaction->transaction_number,
                    'order_date' => $transaction->order_date?->format('Y-m-d'),
                    'customer_name' => $transaction->customer_name,
                    'channel' => $transaction->channel,
                    'status' => $transaction->status,
                    'fulfillment_status' => $transaction->fulfillment_status,
                    'grand_total' => $transaction->grand_total,
                    'verified_payments' => (int) ($transaction->verified_payments_sum ?? 0),
                    'credits' => (int) ($transaction->credits_sum ?? 0),
                    'entered_by' => $transaction->enteredBy?->name,
                ]),
            'stats' => $stats,
            'filters' => [
                'from' => $filters['from'] ?? '',
                'to' => $filters['to'] ?? '',
                'customer' => $filters['customer'] ?? '',
                'status' => $filters['status'] ?? '',
                'channel' => $filters['channel'] ?? '',
                'credit_type' => $filters['credit_type'] ?? '',
                'q' => $filters['q'] ?? '',
            ],
            'permissions' => [
                'create' => auth()->user()?->can('create', SalesTransaction::class) ?? false,
                'export' => auth()->user()?->can('exportReport', SalesTransaction::class) ?? false,
            ],
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', SalesTransaction::class);

        return Inertia::render('Admin/Sales/Form', [
            'transaction' => null,
            'products' => $this->productOptions(),
            'today' => today()->toDateString(),
        ]);
    }

    public function payments(Request $request): Response
    {
        abort_unless($request->user()?->can('manageFinance'), 403);
        $transactions = SalesTransaction::query()
            ->whereNotIn('status', ['draft', 'cancelled', 'returned'])
            ->withSum(['payments as verified_payments_sum' => fn ($query) => $query->where('is_verified', true)], 'amount')
            ->withSum('creditNotes as credits_sum', 'amount')
            ->with(['payments' => fn ($query) => $query->latest('payment_date')])
            ->latest('order_date')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Admin/Sales/Payments', [
            'transactions' => $transactions->through(fn (SalesTransaction $transaction) => [
                'id' => $transaction->id,
                'transaction_number' => $transaction->transaction_number,
                'customer_name' => $transaction->customer_name,
                'grand_total' => $transaction->grand_total,
                'received' => (int) ($transaction->verified_payments_sum ?? 0),
                'credits' => (int) ($transaction->credits_sum ?? 0),
                'balance' => max(0, $transaction->grand_total - (int) ($transaction->verified_payments_sum ?? 0) - (int) ($transaction->credits_sum ?? 0)),
                'payments' => $transaction->payments->map(fn ($payment) => [
                    'date' => $payment->payment_date->format('Y-m-d'),
                    'amount' => $payment->amount,
                    'method' => $payment->method,
                    'reference' => $payment->reference_number,
                    'verified' => $payment->is_verified,
                ])->values(),
            ]),
        ]);
    }

    public function store(Request $request, SalesTransactionService $service): RedirectResponse
    {
        $this->authorize('create', SalesTransaction::class);
        $data = $this->validatedDraft($request);
        $transaction = $service->createDraft($data, $request->user());

        return redirect()->route('admin.sales.show', $transaction)->with('success', 'Draft transaksi berhasil dibuat.');
    }

    public function show(SalesTransaction $salesTransaction): Response
    {
        $this->authorize('view', $salesTransaction);
        $salesTransaction->load([
            'enteredBy:id,name',
            'items.product:id,name',
            'taxComponents',
            'payments.recordedBy:id,name',
            'payments' => fn ($query) => $query->latest('payment_date'),
            'creditNotes' => fn ($query) => $query->latest('credit_date'),
            'attachments' => fn ($query) => $query->latest(),
            'auditEvents.actor:id,name',
        ]);

        return Inertia::render('Admin/Sales/Show', [
            'transaction' => [
                'id' => $salesTransaction->id,
                'transaction_number' => $salesTransaction->transaction_number,
                'order_date' => $salesTransaction->order_date?->format('Y-m-d'),
                'invoice_date' => $salesTransaction->invoice_date?->format('Y-m-d'),
                'channel' => $salesTransaction->channel,
                'customer_name' => $salesTransaction->customer_name,
                'customer_type' => $salesTransaction->customer_type,
                'customer_contact' => $salesTransaction->customer_contact,
                'customer_address' => $salesTransaction->customer_address,
                'document_number' => $salesTransaction->document_number,
                'external_order_number' => $salesTransaction->external_order_number,
                'external_reference_url' => $salesTransaction->external_reference_url,
                'notes' => $salesTransaction->notes,
                'payment_term_days' => $salesTransaction->payment_term_days,
                'due_date' => $salesTransaction->due_date?->format('Y-m-d'),
                'status' => $salesTransaction->status,
                'fulfillment_status' => $salesTransaction->fulfillment_status,
                'subtotal' => $salesTransaction->subtotal,
                'line_discount_total' => $salesTransaction->line_discount_total,
                'discount_total' => $salesTransaction->discount_total,
                'extra_charge_total' => $salesTransaction->extra_charge_total,
                'tax_total' => $salesTransaction->tax_total,
                'grand_total' => $salesTransaction->grand_total,
                'cost_total' => $salesTransaction->cost_total,
                'cost_complete' => $salesTransaction->cost_complete,
                'balance_due' => $salesTransaction->balanceDue(),
                'verified_payments_total' => $salesTransaction->verifiedPaymentsTotal(),
                'credits_total' => $salesTransaction->creditsTotal(),
                'entered_by' => $salesTransaction->enteredBy?->name,
                'items' => $salesTransaction->items->map(fn ($item) => [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'sku' => $item->sku,
                    'product_name' => $item->product_name,
                    'brand' => $item->brand,
                    'model' => $item->model,
                    'quantity' => $item->quantity,
                    'unit' => $item->unit,
                    'unit_price' => $item->unit_price,
                    'line_subtotal' => $item->line_subtotal,
                    'line_discount' => $item->line_discount,
                    'transaction_discount_allocated' => $item->transaction_discount_allocated,
                    'extra_charge_allocated' => $item->extra_charge_allocated,
                    'taxable_base' => $item->taxable_base,
                    'tax_allocated' => $item->tax_allocated,
                    'line_total' => $item->line_total,
                    'cost_unit_price' => $item->cost_unit_price,
                ]),
                'tax_components' => $salesTransaction->taxComponents->map(fn ($tax) => [
                    'id' => $tax->id,
                    'name' => $tax->name,
                    'rate_basis_points' => $tax->rate_basis_points,
                    'tax_base' => $tax->tax_base,
                    'amount' => $tax->amount,
                ]),
                'payments' => $salesTransaction->payments->map(fn (SalesPayment $payment) => [
                    'id' => $payment->id,
                    'payment_number' => $payment->payment_number,
                    'payment_date' => $payment->payment_date?->format('Y-m-d'),
                    'amount' => $payment->amount,
                    'method' => $payment->method,
                    'reference_number' => $payment->reference_number,
                    'cash_account' => $payment->cash_account,
                    'is_verified' => $payment->is_verified,
                    'recorded_by' => $payment->recordedBy?->name,
                ]),
                'credit_notes' => $salesTransaction->creditNotes->map(fn (SalesCreditNote $credit) => [
                    'id' => $credit->id,
                    'credit_number' => $credit->credit_number,
                    'type' => $credit->type,
                    'credit_date' => $credit->credit_date?->format('Y-m-d'),
                    'amount' => $credit->amount,
                    'reason' => $credit->reason,
                ]),
                'attachments' => $salesTransaction->attachments->map(fn ($attachment) => [
                    'id' => $attachment->id,
                    'category' => $attachment->category,
                    'original_name' => $attachment->original_name,
                    'size' => $attachment->size,
                    'payment_id' => $attachment->sales_payment_id,
                    'download_url' => route('admin.sales.attachments.download', [$salesTransaction, $attachment]),
                ]),
                'audit_events' => $salesTransaction->auditEvents->map(fn ($event) => [
                    'action' => $event->action,
                    'actor' => $event->actor?->name ?? 'Sistem',
                    'reason' => $event->reason,
                    'before' => $event->before_data,
                    'after' => $event->after_data,
                    'created_at' => $event->created_at?->toDateTimeString(),
                ]),
            ],
            'today' => today()->toDateString(),
            'permissions' => [
                'edit' => auth()->user()?->can('update', $salesTransaction) ?? false,
                'confirm' => auth()->user()?->can('confirm', $salesTransaction) ?? false,
                'cancel' => auth()->user()?->can('cancel', $salesTransaction) ?? false,
                'payment' => auth()->user()?->can('recordPayment', $salesTransaction) ?? false,
                'verifyPayment' => auth()->user()?->can('verifyPayment', $salesTransaction) ?? false,
                'credit' => auth()->user()?->can('credit', $salesTransaction) ?? false,
                'fulfillment' => auth()->user()?->can('manageFulfillment', $salesTransaction) ?? false,
                'attachment' => auth()->user()?->can('uploadAttachment', $salesTransaction) ?? false,
                'print' => auth()->user()?->can('viewReport', SalesTransaction::class) ?? false,
            ],
        ]);
    }

    public function edit(SalesTransaction $salesTransaction): Response|RedirectResponse
    {
        $this->authorize('update', $salesTransaction);
        if ($salesTransaction->status !== 'draft') {
            return redirect()->route('admin.sales.show', $salesTransaction)
                ->withErrors(['status' => 'Transaksi hanya dapat diubah saat berstatus draft.']);
        }

        $salesTransaction->load(['items', 'taxComponents']);

        return Inertia::render('Admin/Sales/Form', [
            'transaction' => [
                'id' => $salesTransaction->id,
                'order_date' => $salesTransaction->order_date?->format('Y-m-d'),
                'invoice_date' => $salesTransaction->invoice_date?->format('Y-m-d'),
                'channel' => $salesTransaction->channel,
                'customer_name' => $salesTransaction->customer_name,
                'customer_type' => $salesTransaction->customer_type,
                'customer_contact' => $salesTransaction->customer_contact,
                'customer_address' => $salesTransaction->customer_address,
                'document_number' => $salesTransaction->document_number,
                'external_order_number' => $salesTransaction->external_order_number,
                'external_reference_url' => $salesTransaction->external_reference_url,
                'notes' => $salesTransaction->notes,
                'payment_term_days' => $salesTransaction->payment_term_days,
                'due_date' => $salesTransaction->due_date?->format('Y-m-d'),
                'transaction_discount' => $salesTransaction->discount_total,
                'extra_charges' => $salesTransaction->extra_charge_total,
                'items' => $salesTransaction->items->map(fn ($item) => [
                    'product_id' => $item->product_id,
                    'sku' => $item->sku,
                    'product_name' => $item->product_name,
                    'brand' => $item->brand,
                    'model' => $item->model,
                    'quantity' => $item->quantity,
                    'unit' => $item->unit,
                    'unit_price' => $item->unit_price,
                    'line_discount' => $item->line_discount,
                    'cost_unit_price' => $item->cost_unit_price,
                ]),
                'tax_components' => $salesTransaction->taxComponents->map(fn ($tax) => [
                    'name' => $tax->name,
                    'rate_percent' => $tax->rate_basis_points === null ? '' : $tax->rate_basis_points / 100,
                    'amount' => $tax->amount,
                ]),
            ],
            'products' => $this->productOptions(),
            'today' => today()->toDateString(),
        ]);
    }

    public function update(Request $request, SalesTransaction $salesTransaction, SalesTransactionService $service): RedirectResponse
    {
        $this->authorize('update', $salesTransaction);
        $data = $this->validatedDraft($request);
        $service->updateDraft($salesTransaction, $data, $request->user());

        return redirect()->route('admin.sales.show', $salesTransaction)->with('success', 'Draft transaksi berhasil diperbarui.');
    }

    public function confirm(Request $request, SalesTransaction $salesTransaction, SalesTransactionService $service): RedirectResponse
    {
        $this->authorize('confirm', $salesTransaction);
        $service->confirm($salesTransaction, $request->user());

        return back()->with('success', 'Transaksi berhasil dikonfirmasi.');
    }

    public function cancel(Request $request, SalesTransaction $salesTransaction, SalesTransactionService $service): RedirectResponse
    {
        $this->authorize('cancel', $salesTransaction);
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:2000']]);
        $service->cancel($salesTransaction, $data['reason'], $request->user());

        return back()->with('success', 'Transaksi dibatalkan dan alasan tersimpan di audit trail.');
    }

    public function fulfillment(Request $request, SalesTransaction $salesTransaction, SalesTransactionService $service): RedirectResponse
    {
        $this->authorize('manageFulfillment', $salesTransaction);
        $data = $request->validate(['fulfillment_status' => ['required', 'in:pending,processing,shipped,completed,cancelled']]);
        $service->updateFulfillment($salesTransaction, $data['fulfillment_status'], $request->user());

        return back()->with('success', 'Status pemenuhan berhasil diperbarui.');
    }

    public function payment(Request $request, SalesTransaction $salesTransaction, SalesTransactionService $service): RedirectResponse
    {
        $this->authorize('recordPayment', $salesTransaction);
        $data = $request->validate([
            'idempotency_key' => ['required', 'uuid'],
            'payment_date' => ['required', 'date', 'after_or_equal:'.$salesTransaction->order_date->format('Y-m-d'), 'before_or_equal:today'],
            'amount' => ['required', 'integer', 'min:1', 'max:1000000000000000'],
            'method' => ['required', 'in:cash,transfer,other'],
            'reference_number' => ['nullable', 'string', 'max:150', 'unique:sales_payments,reference_number,NULL,id,sales_transaction_id,'.$salesTransaction->id],
            'cash_account' => ['nullable', 'string', 'max:150'],
            'is_verified' => ['required', 'boolean'],
        ]);
        $service->recordPayment($salesTransaction, $data, $request->user());

        return back()->with('success', 'Pembayaran berhasil dicatat.');
    }

    public function verifyPayment(Request $request, SalesTransaction $salesTransaction, SalesPayment $payment, SalesTransactionService $service): RedirectResponse
    {
        $this->authorize('verifyPayment', $salesTransaction);
        abort_unless($payment->sales_transaction_id === $salesTransaction->id, 404);
        $service->verifyPayment($payment, $request->user());

        return back()->with('success', 'Pembayaran berhasil diverifikasi.');
    }

    public function credit(Request $request, SalesTransaction $salesTransaction, SalesTransactionService $service): RedirectResponse
    {
        $this->authorize('credit', $salesTransaction);
        $data = $request->validate([
            'idempotency_key' => ['required', 'uuid'],
            'type' => ['required', 'in:return,correction'],
            'credit_date' => ['required', 'date', 'after_or_equal:'.$salesTransaction->order_date->format('Y-m-d'), 'before_or_equal:today'],
            'amount' => ['required', 'integer', 'min:1', 'max:1000000000000000'],
            'reason' => ['required', 'string', 'min:5', 'max:2000'],
        ]);
        $service->recordCredit($salesTransaction, $data, $request->user());

        return back()->with('success', 'Nota kredit berhasil dicatat.');
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function productOptions(): array
    {
        return Product::query()->orderBy('name')->get(['id', 'name', 'brand', 'model', 'price'])
            ->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'brand' => $product->brand,
                'model' => $product->model,
                'catalog_price' => $product->price,
            ])->all();
    }

    /**
     * @return array<string, mixed>
     */
    private function validatedDraft(Request $request): array
    {
        $externalOrderNumberRule = Rule::unique('sales_transactions', 'external_order_number')
            ->where(fn ($query) => $query->where('channel', $request->input('channel')));
        $boundTransaction = $request->route('salesTransaction');
        if ($boundTransaction instanceof SalesTransaction) {
            $externalOrderNumberRule->ignore($boundTransaction->id);
        }

        $data = $request->validate([
            'order_date' => ['required', 'date'],
            'invoice_date' => ['nullable', 'date', 'after_or_equal:order_date'],
            'channel' => ['required', 'in:manual,ekatalog'],
            'customer_name' => ['required', 'string', 'max:255'],
            'customer_type' => ['required', 'in:individual,company,institution'],
            'customer_contact' => ['nullable', 'string', 'max:255'],
            'customer_address' => ['nullable', 'string', 'max:5000'],
            'document_number' => ['nullable', 'string', 'max:150'],
            'external_order_number' => ['nullable', 'string', 'max:150', $externalOrderNumberRule],
            'external_reference_url' => ['nullable', 'url:http,https', 'max:2048'],
            'notes' => ['nullable', 'string', 'max:10000'],
            'payment_term_days' => ['required', 'integer', 'min:0', 'max:3650'],
            'due_date' => ['nullable', 'date', 'after_or_equal:order_date'],
            'transaction_discount' => ['required', 'integer', 'min:0', 'max:1000000000000000'],
            'extra_charges' => ['required', 'integer', 'min:0', 'max:1000000000000000'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.product_id' => ['nullable', 'integer', 'exists:products,id'],
            'items.*.sku' => ['nullable', 'string', 'max:100'],
            'items.*.product_name' => ['required_without:items.*.product_id', 'nullable', 'string', 'max:255'],
            'items.*.brand' => ['nullable', 'string', 'max:255'],
            'items.*.model' => ['nullable', 'string', 'max:255'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:100000', 'decimal:0,3'],
            'items.*.unit' => ['required', 'string', 'max:40'],
            'items.*.unit_price' => ['required', 'integer', 'min:1', 'max:1000000000'],
            'items.*.line_discount' => ['required', 'integer', 'min:0', 'max:1000000000000000'],
            'items.*.cost_unit_price' => ['nullable', 'integer', 'min:0', 'max:1000000000'],
            'tax_components' => ['nullable', 'array', 'max:10'],
            'tax_components.*.name' => ['required', 'string', 'max:100'],
            'tax_components.*.rate_percent' => ['nullable', 'numeric', 'min:0', 'max:100', 'decimal:0,2'],
            'tax_components.*.amount' => ['required', 'integer', 'min:0', 'max:100000000000000'],
        ]);

        foreach ($data['items'] as $index => $item) {
            if (empty($item['product_id']) && blank($item['product_name'] ?? null)) {
                throw ValidationException::withMessages(["items.{$index}.product_name" => 'Nama item bebas wajib diisi.']);
            }
            $quantityParts = explode('.', (string) $item['quantity'], 2);
            $quantityMilli = ((int) $quantityParts[0] * 1000) + (int) str_pad(substr($quantityParts[1] ?? '', 0, 3), 3, '0');
            $lineSubtotal = intdiv($quantityMilli * (int) $item['unit_price'] + 500, 1000);
            if (($item['line_discount'] ?? 0) > $lineSubtotal) {
                throw ValidationException::withMessages(["items.{$index}.line_discount" => 'Diskon baris melebihi nilai baris item.']);
            }
        }

        return $data;
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function filteredQuery(array $filters): Builder
    {
        $query = SalesTransaction::query()
            ->when(auth()->user()?->isSales(), fn (Builder $builder) => $builder->where('entered_by', auth()->id()));

        return $query
            ->when($filters['from'] ?? null, fn (Builder $builder, $from) => $builder->whereDate('order_date', '>=', $from))
            ->when($filters['to'] ?? null, fn (Builder $builder, $to) => $builder->whereDate('order_date', '<=', $to))
            ->when($filters['customer'] ?? null, fn (Builder $builder, $customer) => $builder->where('customer_name', 'like', '%'.trim($customer).'%'))
            ->when($filters['status'] ?? null, fn (Builder $builder, $status) => $builder->where('status', $status))
            ->when($filters['channel'] ?? null, fn (Builder $builder, $channel) => $builder->where('channel', $channel))
            ->when($filters['credit_type'] ?? null, fn (Builder $builder, $type) => $builder->whereHas('creditNotes', fn (Builder $credits) => $credits->where('type', $type)))
            ->when($filters['q'] ?? null, function (Builder $builder, $search) {
                $search = trim($search);
                $builder->where(function (Builder $searchQuery) use ($search) {
                    $searchQuery->where('transaction_number', 'like', "%{$search}%")
                        ->orWhere('external_order_number', 'like', "%{$search}%")
                        ->orWhere('document_number', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%")
                        ->orWhereHas('payments', fn (Builder $payments) => $payments
                            ->where('payment_number', 'like', "%{$search}%")
                            ->orWhere('reference_number', 'like', "%{$search}%"))
                        ->orWhereHas('creditNotes', fn (Builder $credits) => $credits
                            ->where('credit_number', 'like', "%{$search}%"));
                });
            });
    }
}
