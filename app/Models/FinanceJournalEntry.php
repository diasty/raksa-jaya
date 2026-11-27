<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FinanceJournalEntry extends Model
{
    protected $fillable = [
        'entry_date',
        'reference_type',
        'reference_id',
        'account_id',
        'debit',
        'credit',
        'description',
        'is_verified',
        'created_by',
    ];

    protected $casts = [
        'entry_date' => 'date:Y-m-d',
        'debit' => 'decimal:6',
        'credit' => 'decimal:6',
        'is_verified' => 'boolean',
    ];

    public function account(): BelongsTo
    {
        return $this->belongsTo(FinanceAccount::class, 'account_id');
    }
}
