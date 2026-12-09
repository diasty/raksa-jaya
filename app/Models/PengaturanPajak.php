<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PengaturanPajak extends Model
{
    public const KUNCI_AKTIF = 'aktif';

    protected $table = 'pengaturan_pajak';

    protected $fillable = [
        'tarif_ppn',
        'tarif_pph',
        'diubah_oleh',
    ];

    protected $casts = [
        'tarif_ppn' => 'decimal:4',
        'tarif_pph' => 'decimal:4',
    ];

    public static function aktif(): self
    {
        return static::query()->firstOrCreate(
            ['kunci' => self::KUNCI_AKTIF],
            ['tarif_ppn' => 11.0000, 'tarif_pph' => 0.5000],
        );
    }

    public function pengubah(): BelongsTo
    {
        return $this->belongsTo(User::class, 'diubah_oleh');
    }
}
