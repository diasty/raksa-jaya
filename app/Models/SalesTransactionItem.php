<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalesTransactionItem extends Model
{
    protected $fillable = [
        'product_id',
        'sku',
        'product_name',
        'brand',
        'model',
        'quantity',
        'unit',
        'unit_price',
        'line_subtotal',
        'line_discount',
        'transaction_discount_allocated',
        'extra_charge_allocated',
        'taxable_base',
        'tax_allocated',
        'line_total',
        'cost_unit_price',
    ];

    protected $casts = [
        'quantity' => 'decimal:3',
        'unit_price' => 'integer',
        'line_subtotal' => 'integer',
        'line_discount' => 'integer',
        'transaction_discount_allocated' => 'integer',
        'extra_charge_allocated' => 'integer',
        'taxable_base' => 'integer',
        'tax_allocated' => 'integer',
        'line_total' => 'integer',
        'cost_unit_price' => 'integer',
    ];

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(SalesTransaction::class, 'sales_transaction_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
