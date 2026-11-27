<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalesCreditNote extends Model
{
    protected $fillable = [
        'sales_transaction_id',
        'credit_number',
        'idempotency_key',
        'type',
        'credit_date',
        'amount',
        'reason',
        'created_by',
    ];

    protected $casts = [
        'credit_date' => 'date:Y-m-d',
        'amount' => 'integer',
    ];

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(SalesTransaction::class, 'sales_transaction_id');
    }
}
