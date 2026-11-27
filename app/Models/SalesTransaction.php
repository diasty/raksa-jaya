<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SalesTransaction extends Model
{
    protected $fillable = [
        'order_date',
        'invoice_date',
        'channel',
        'customer_name',
        'customer_type',
        'customer_contact',
        'customer_address',
        'document_number',
        'external_order_number',
        'external_reference_url',
        'notes',
        'entered_by',
        'currency',
        'payment_term_days',
        'due_date',
        'status',
        'fulfillment_status',
        'subtotal',
        'line_discount_total',
        'discount_total',
        'extra_charge_total',
        'tax_total',
        'grand_total',
        'cost_total',
        'cost_complete',
        'void_reason',
        'confirmed_at',
    ];

    protected $casts = [
        'order_date' => 'date:Y-m-d',
        'invoice_date' => 'date:Y-m-d',
        'due_date' => 'date:Y-m-d',
        'confirmed_at' => 'datetime',
        'payment_term_days' => 'integer',
        'subtotal' => 'integer',
        'line_discount_total' => 'integer',
        'discount_total' => 'integer',
        'extra_charge_total' => 'integer',
        'tax_total' => 'integer',
        'grand_total' => 'integer',
        'cost_total' => 'integer',
        'cost_complete' => 'boolean',
    ];

    public function enteredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'entered_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(SalesTransactionItem::class);
    }

    public function taxComponents(): HasMany
    {
        return $this->hasMany(SalesTaxComponent::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(SalesPayment::class);
    }

    public function creditNotes(): HasMany
    {
        return $this->hasMany(SalesCreditNote::class);
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(SalesAttachment::class);
    }

    public function auditEvents(): HasMany
    {
        return $this->hasMany(SalesAuditEvent::class)->latest('created_at');
    }

    public function verifiedPaymentsTotal(): int
    {
        return (int) $this->payments()->where('is_verified', true)->sum('amount');
    }

    public function paymentsTotal(): int
    {
        return (int) $this->payments()->sum('amount');
    }

    public function creditsTotal(): int
    {
        return (int) $this->creditNotes()->sum('amount');
    }

    public function balanceDue(): int
    {
        if (in_array($this->status, ['draft', 'cancelled'], true)) {
            return 0;
        }

        return $this->grand_total - $this->creditsTotal() - $this->verifiedPaymentsTotal();
    }
}
