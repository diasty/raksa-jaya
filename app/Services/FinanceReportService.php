<?php

namespace App\Services;

use App\Models\FinanceExpense;
use App\Models\SalesCreditNote;
use App\Models\SalesPayment;
use App\Models\SalesTransaction;
use App\Models\TaxConfig;
use App\Models\TaxTransaction;
use Illuminate\Support\Carbon;

class FinanceReportService
{
    /**
     * @param  array<string, string|null>  $filters
     * @return array<string, mixed>
     */
    public function dashboard(array $filters): array
    {
        $from = ! empty($filters['from']) ? Carbon::parse($filters['from'])->startOfDay() : now()->startOfMonth();
        $to = ! empty($filters['to']) ? Carbon::parse($filters['to'])->endOfDay() : now()->endOfDay();
        $channel = $filters['channel'] ?? null;

        $sales = SalesTransaction::query()
            ->whereBetween('order_date', [$from->toDateString(), $to->toDateString()])
            ->whereNotIn('status', ['draft', 'cancelled'])
            ->when($channel, fn ($query, $channel) => $query->where('channel', $channel))
            ->get();

        $credits = SalesCreditNote::query()
            ->whereBetween('credit_date', [$from->toDateString(), $to->toDateString()])
            ->whereHas('transaction', fn ($query) => $query
                ->whereNotIn('status', ['draft', 'cancelled'])
                ->when($channel, fn ($query, $channel) => $query->where('channel', $channel)))
            ->sum('amount');
        $grossSales = (int) $sales->sum('grand_total');
        $netSales = $grossSales - (int) $credits;
        $cogs = (int) $sales->where('cost_complete', true)->sum('cost_total');
        $incompleteCogs = (int) $sales->where('cost_complete', false)->count();

        $operatingExpenses = (float) FinanceExpense::query()
            ->whereBetween('transaction_date', [$from->toDateString(), $to->toDateString()])
            ->whereIn('expense_type', ['operating', 'expense'])
            ->whereIn('status', ['posted', 'verified'])
            ->sum('amount');
        $incomeOther = (float) FinanceExpense::query()
            ->whereBetween('transaction_date', [$from->toDateString(), $to->toDateString()])
            ->where('expense_type', 'other_income')
            ->whereIn('status', ['posted', 'verified'])
            ->sum('amount');
        $otherExpense = (float) FinanceExpense::query()
            ->whereBetween('transaction_date', [$from->toDateString(), $to->toDateString()])
            ->where('expense_type', 'other_expense')
            ->whereIn('status', ['posted', 'verified'])
            ->sum('amount');

        $grossProfit = $netSales - $cogs;
        $operatingProfit = $grossProfit - $operatingExpenses;
        $preTaxProfit = $operatingProfit + $incomeOther - $otherExpense;

        $verifiedIncomingPayments = (int) SalesPayment::query()
            ->whereBetween('payment_date', [$from->toDateString(), $to->toDateString()])
            ->where('is_verified', true)
            ->when($channel, fn ($query, $channel) => $query->whereHas('transaction', fn ($transaction) => $transaction->where('channel', $channel)))
            ->sum('amount');

        $outgoingCash = (float) FinanceExpense::query()
            ->whereBetween('transaction_date', [$from->toDateString(), $to->toDateString()])
            ->whereIn('status', ['posted', 'verified'])
            ->whereIn('expense_type', ['operating', 'expense', 'purchase_inventory', 'purchase_asset', 'other_expense'])
            ->sum('amount');

        $receivable = (int) SalesTransaction::query()
            ->whereNotIn('status', ['draft', 'cancelled', 'returned'])
            ->get()
            ->sum(fn (SalesTransaction $transaction) => max(0, $transaction->balanceDue()));

        $estimatedTax = (float) TaxTransaction::query()
            ->whereBetween('tax_date', [$from->toDateString(), $to->toDateString()])
            ->where('status', 'pending')
            ->sum('amount');
        $unreconciledTax = (float) TaxTransaction::query()
            ->whereBetween('tax_date', [$from->toDateString(), $to->toDateString()])
            ->whereIn('status', ['pending', 'verified'])
            ->sum('amount');
        $verifiedTax = (float) TaxTransaction::query()
            ->whereBetween('tax_date', [$from->toDateString(), $to->toDateString()])
            ->where('status', 'verified')
            ->sum('amount');
        $reconciledTax = (float) TaxTransaction::query()
            ->whereBetween('tax_date', [$from->toDateString(), $to->toDateString()])
            ->where('status', 'reconciled')
            ->sum('amount');

        $pendingExpenses = FinanceExpense::query()
            ->whereBetween('transaction_date', [$from->toDateString(), $to->toDateString()])
            ->where('status', 'draft')
            ->count();
        $pendingPayments = SalesPayment::query()
            ->whereBetween('payment_date', [$from->toDateString(), $to->toDateString()])
            ->where('is_verified', false)
            ->count();
        $pendingTax = TaxTransaction::query()
            ->whereBetween('tax_date', [$from->toDateString(), $to->toDateString()])
            ->where('status', 'pending')
            ->count();
        $unmappedReturns = SalesCreditNote::query()
            ->where('type', 'return')
            ->whereBetween('credit_date', [$from->toDateString(), $to->toDateString()])
            ->whereHas('transaction', fn ($query) => $query
                ->whereNotIn('status', ['draft', 'cancelled'])
                ->when($channel, fn ($query, $channel) => $query->where('channel', $channel)))
            ->count();

        $config = TaxConfig::query()
            ->where('effective_from', '<=', $from->toDateString())
            ->where(fn ($query) => $query->whereNull('effective_to')->orWhere('effective_to', '>=', $to->toDateString()))
            ->where('status', 'verified')
            ->latest('effective_from')
            ->first();

        $reasons = [];
        if ($incompleteCogs > 0) {
            $reasons[] = "{$incompleteCogs} transaksi memiliki HPP belum lengkap.";
        }
        if ($pendingPayments > 0) {
            $reasons[] = "{$pendingPayments} pembayaran masih menunggu verifikasi.";
        }
        if ($pendingExpenses > 0) {
            $reasons[] = "{$pendingExpenses} pengeluaran belum diposting.";
        }
        if ($pendingTax > 0) {
            $reasons[] = "{$pendingTax} data pajak belum diverifikasi.";
        }
        if ($unmappedReturns > 0) {
            $reasons[] = "{$unmappedReturns} retur belum dipetakan ke HPP barang yang dikembalikan.";
        }
        if (! $config) {
            $reasons[] = 'Konfigurasi pajak badan usaha yang berlaku belum diverifikasi.';
        }

        return [
            'period' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
            'net_sales' => $netSales,
            'gross_sales' => $grossSales,
            'returns_and_discounts' => (int) $credits,
            'cogs' => $cogs,
            'gross_profit' => $grossProfit,
            'operating_expenses' => (int) round($operatingExpenses),
            'operating_profit' => (int) round($operatingProfit),
            'other_income' => (int) round($incomeOther),
            'other_expense' => (int) round($otherExpense),
            'pre_tax_profit_estimate' => (int) round($preTaxProfit),
            'verified_incoming_payments' => $verifiedIncomingPayments,
            'outgoing_cash' => (int) round($outgoingCash),
            'receivable' => $receivable,
            'estimated_tax' => (int) round($estimatedTax),
            'verified_tax' => (int) round($verifiedTax),
            'reconciled_tax' => (int) round($reconciledTax),
            'pending_tax_unreconciled' => (int) round($unreconciledTax),
            'gross_margin_percent' => $netSales > 0 ? round($grossProfit / $netSales * 100, 2) : null,
            'temporary' => count($reasons) > 0,
            'temporary_reasons' => $reasons,
            'tax_config' => $config ? [
                'is_pkp' => $config->is_pkp,
                'pph_regime' => $config->pph_regime,
                'status' => $config->status,
                'effective_from' => $config->effective_from->toDateString(),
            ] : null,
            'sales_by_channel' => $this->salesByChannel($from, $to, $channel),
            'sales_by_period' => $this->salesByPeriod($from, $to, $channel),
            'receivable_aging' => $this->receivableAging(),
            'cash_summary' => [
                'incoming_verified' => $verifiedIncomingPayments,
                'outgoing_paid' => (int) round($outgoingCash),
                'net_cash_movement' => $verifiedIncomingPayments - (int) round($outgoingCash),
            ],
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function salesByChannel(Carbon $from, Carbon $to, ?string $selectedChannel = null): array
    {
        $rows = [];
        foreach (array_filter(['manual', 'ekatalog'], fn ($channel) => ! $selectedChannel || $selectedChannel === $channel) as $channel) {
            $sales = SalesTransaction::query()
                ->whereBetween('order_date', [$from->toDateString(), $to->toDateString()])
                ->where('channel', $channel)
                ->whereNotIn('status', ['draft', 'cancelled'])
                ->get();
            $gross = (int) $sales->sum('grand_total');
            $credits = (int) SalesCreditNote::query()
                ->whereBetween('credit_date', [$from->toDateString(), $to->toDateString()])
                ->whereHas('transaction', fn ($query) => $query
                    ->where('channel', $channel)
                    ->whereNotIn('status', ['draft', 'cancelled']))
                ->sum('amount');
            $cogs = (int) $sales->where('cost_complete', true)->sum('cost_total');
            $rows[] = [
                'channel' => strtoupper($channel),
                'transactions' => $sales->count(),
                'gross_sales' => $gross,
                'credits' => $credits,
                'net_sales' => $gross - $credits,
                'cogs' => $cogs,
                'gross_profit' => $gross - $credits - $cogs,
            ];
        }

        return $rows;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function salesByPeriod(Carbon $from, Carbon $to, ?string $channel = null): array
    {
        $days = $from->diffInDays($to) + 1;
        $groupFormat = $days > 370 ? 'Y-m' : 'Y-m-d';
        $rows = SalesTransaction::query()
            ->whereBetween('order_date', [$from->toDateString(), $to->toDateString()])
            ->whereNotIn('status', ['draft', 'cancelled'])
            ->when($channel, fn ($query, $channel) => $query->where('channel', $channel))
            ->orderBy('order_date')
            ->get()
            ->groupBy(fn (SalesTransaction $transaction) => $transaction->order_date->format($groupFormat))
            ->map(function ($transactions, $period) {
                $gross = (int) $transactions->sum('grand_total');
                $cogs = (int) $transactions->where('cost_complete', true)->sum('cost_total');

                return [
                    'period' => $period,
                    'gross_sales' => $gross,
                    'cogs' => $cogs,
                ];
            })
            ->all();

        $creditRows = SalesCreditNote::query()
            ->whereBetween('credit_date', [$from->toDateString(), $to->toDateString()])
            ->whereHas('transaction', fn ($query) => $query
                ->whereNotIn('status', ['draft', 'cancelled'])
                ->when($channel, fn ($query, $channel) => $query->where('channel', $channel)))
            ->get(['credit_date', 'amount'])
            ->groupBy(fn (SalesCreditNote $credit) => $credit->credit_date->format($groupFormat))
            ->map(fn ($credits) => (int) $credits->sum('amount'));

        foreach ($creditRows as $period => $amount) {
            $rows[$period] = $rows[$period] ?? ['period' => $period, 'gross_sales' => 0, 'cogs' => 0];
            $rows[$period]['credits'] = (int) $amount;
        }

        $rows = collect($rows)->map(function (array $row) {
            $credits = $row['credits'] ?? 0;
            $netSales = $row['gross_sales'] - $credits;

            return [
                'period' => $row['period'],
                'gross_sales' => $row['gross_sales'],
                'credits' => $credits,
                'net_sales' => $netSales,
                'cogs' => $row['cogs'],
                'gross_profit' => $netSales - $row['cogs'],
            ];
        })->sortBy('period')->values();

        return $rows->all();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function receivableAging(): array
    {
        $buckets = [
            '0-30' => [0, 30],
            '31-60' => [31, 60],
            '61-90' => [61, 90],
            '>90' => [91, PHP_INT_MAX],
        ];
        $result = [];
        foreach ($buckets as $name => [$minimum, $maximum]) {
            $amount = 0;
            $count = 0;
            foreach (SalesTransaction::query()
                ->whereNotIn('status', ['draft', 'cancelled', 'returned'])
                ->get() as $transaction) {
                $due = max(0, $transaction->balanceDue());
                if ($due <= 0) {
                    continue;
                }
                $age = $transaction->due_date ? now()->diffInDays($transaction->due_date, false) : 0;
                $pastDue = max(0, $age > 0 ? 0 : abs($age));
                if ($pastDue >= $minimum && $pastDue <= $maximum) {
                    $amount += $due;
                    $count++;
                }
            }
            $result[] = ['bucket' => $name, 'count' => $count, 'amount' => $amount];
        }

        return $result;
    }
}
