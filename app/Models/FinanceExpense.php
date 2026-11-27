<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FinanceExpense extends Model
{
    protected $fillable = [
        'idempotency_key',
        'transaction_date',
        'vendor_name',
        'document_number',
        'account_id',
        'expense_type',
        'description',
        'amount',
        'payment_method',
        'payment_reference',
        'link_type',
        'sales_transaction_id',
        'product_id',
        'document_path',
        'document_name',
        'status',
        'created_by',
        'verified_by',
        'verified_at',
    ];

    protected $casts = [
        'transaction_date' => 'date:Y-m-d',
        'amount' => 'decimal:6',
        'verified_at' => 'datetime',
    ];

    public function account(): BelongsTo
    {
        return $this->belongsTo(FinanceAccount::class, 'account_id');
    }

    public function salesTransaction(): BelongsTo
    {
        return $this->belongsTo(SalesTransaction::class, 'sales_transaction_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function taxTransactions(): HasMany
    {
        return $this->hasMany(TaxTransaction::class, 'expense_id');
    }
}
