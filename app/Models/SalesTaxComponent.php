<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalesTaxComponent extends Model
{
    protected $fillable = [
        'name',
        'rate_basis_points',
        'tax_base',
        'amount',
    ];

    protected $casts = [
        'rate_basis_points' => 'integer',
        'tax_base' => 'integer',
        'amount' => 'integer',
    ];

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(SalesTransaction::class, 'sales_transaction_id');
    }
}
