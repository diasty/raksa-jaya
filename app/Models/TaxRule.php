<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TaxRule extends Model
{
    protected $fillable = [
        'tax_type',
        'name',
        'dpp_method',
        'nominal_rate',
        'channel',
        'is_active',
        'is_automatic',
        'effective_from',
        'effective_to',
        'source_reference',
        'notes',
        'set_by',
    ];

    protected $casts = [
        'nominal_rate' => 'decimal:6',
        'is_active' => 'boolean',
        'is_automatic' => 'boolean',
        'effective_from' => 'date:Y-m-d',
        'effective_to' => 'date:Y-m-d',
    ];

    public function setBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'set_by');
    }
}
