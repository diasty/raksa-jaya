<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SalesTransaction;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SalesPrintController extends Controller
{
    public function invoice(SalesTransaction $salesTransaction): Response
    {
        abort_unless(auth()->user()?->can('viewReport', SalesTransaction::class), 403);
        abort_if($salesTransaction->status === 'draft', 404);
        $salesTransaction->load(['items', 'taxComponents', 'payments', 'creditNotes']);

        return response()->view('admin.sales.invoice', [
            'transaction' => $salesTransaction,
            'company' => config('sales'),
            'balanceDue' => $salesTransaction->balanceDue(),
            'documentType' => 'invoice',
        ]);
    }

    public function receipt(SalesTransaction $salesTransaction): Response
    {
        abort_unless(auth()->user()?->can('viewReport', SalesTransaction::class), 403);
        abort_if($salesTransaction->status === 'draft', 404);
        $salesTransaction->load(['items', 'payments', 'creditNotes']);

        return response()->view('admin.sales.invoice', [
            'transaction' => $salesTransaction,
            'company' => config('sales'),
            'balanceDue' => $salesTransaction->balanceDue(),
            'documentType' => 'receipt',
        ]);
    }

    public function report(Request $request): Response
    {
        abort_unless($request->user()?->can('viewReport', SalesTransaction::class), 403);
        $filters = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'customer' => ['nullable', 'string', 'max:150'],
            'status' => ['nullable', 'in:draft,confirmed,partially_paid,paid,cancelled,returned'],
            'channel' => ['nullable', 'in:manual,ekatalog'],
            'q' => ['nullable', 'string', 'max:150'],
        ]);
        $transactions = $this->query($filters)->withSum('creditNotes as credits_sum', 'amount')
            ->withSum(['payments as verified_payments_sum' => fn ($payments) => $payments->where('is_verified', true)], 'amount')
            ->orderBy('order_date')
            ->get();

        return response()->view('admin.sales.report', [
            'transactions' => $transactions,
            'company' => config('sales'),
            'filters' => $filters,
            'rowCount' => $transactions->count(),
            'totalValue' => $transactions->whereNotIn('status', ['draft', 'cancelled'])
                ->sum(fn ($transaction) => $transaction->grand_total - (int) $transaction->credits_sum),
            'totalReceived' => $transactions->sum(fn ($transaction) => (int) $transaction->verified_payments_sum),
            'totalReceivable' => $transactions->whereNotIn('status', ['draft', 'cancelled'])
                ->sum(fn ($transaction) => max(
                    0,
                    $transaction->grand_total - (int) $transaction->credits_sum - (int) $transaction->verified_payments_sum,
                )),
        ]);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function query(array $filters)
    {
        return SalesTransaction::query()
            ->when($filters['from'] ?? null, fn ($query, $from) => $query->whereDate('order_date', '>=', $from))
            ->when($filters['to'] ?? null, fn ($query, $to) => $query->whereDate('order_date', '<=', $to))
            ->when($filters['customer'] ?? null, fn ($query, $customer) => $query->where('customer_name', 'like', '%'.trim($customer).'%'))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($filters['channel'] ?? null, fn ($query, $channel) => $query->where('channel', $channel))
            ->when($filters['q'] ?? null, function ($query, $search) {
                $search = trim($search);
                $query->where(fn ($inner) => $inner
                    ->where('transaction_number', 'like', "%{$search}%")
                    ->orWhere('external_order_number', 'like', "%{$search}%")
                    ->orWhere('document_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhereHas('payments', fn ($payments) => $payments
                        ->where('payment_number', 'like', "%{$search}%")
                        ->orWhere('reference_number', 'like', "%{$search}%"))
                    ->orWhereHas('creditNotes', fn ($credits) => $credits->where('credit_number', 'like', "%{$search}%")));
            });
    }
}
