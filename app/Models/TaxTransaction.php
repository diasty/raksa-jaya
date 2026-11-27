<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TaxTransaction extends Model
{
    protected $fillable = [
        'idempotency_key',
        'tax_date',
        'tax_type',
        'tax_role',
        'channel',
        'dpp',
        'rate',
        'amount',
        'document_number',
        'proof_number',
        'counterparty',
        'withholding_status',
        'sales_transaction_id',
        'expense_id',
        'tax_rule_id',
        'status',
        'reconciliation_note',
        'created_by',
        'verified_by',
        'verified_at',
    ];

    protected $casts = [
        'tax_date' => 'date:Y-m-d',
        'dpp' => 'decimal:6',
        'rate' => 'decimal:6',
        'amount' => 'decimal:6',
        'verified_at' => 'datetime',
    ];

    public function salesTransaction(): BelongsTo
    {
        return $this->belongsTo(SalesTransaction::class, 'sales_transaction_id');
    }

    public function expense(): BelongsTo
    {
        return $this->belongsTo(FinanceExpense::class, 'expense_id');
    }

    public function rule(): BelongsTo
    {
        return $this->belongsTo(TaxRule::class, 'tax_rule_id');
    }
}
