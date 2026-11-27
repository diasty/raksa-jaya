<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TaxConfig extends Model
{
    protected $fillable = [
        'is_pkp',
        'pph_regime',
        'entity_name',
        'npwp',
        'transaction_object_policy',
        'withholding_identity',
        'notes',
        'effective_from',
        'effective_to',
        'status',
        'set_by',
        'verified_by',
        'verified_at',
        'source_reference',
    ];

    protected $casts = [
        'is_pkp' => 'boolean',
        'effective_from' => 'date:Y-m-d',
        'effective_to' => 'date:Y-m-d',
        'verified_at' => 'datetime',
    ];

    public function setBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'set_by');
    }

    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }
}
