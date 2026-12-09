<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Penjualan extends Model
{
    use HasFactory;

    protected $table = 'penjualan';

    protected $fillable = [
        'pengguna_id',
        'nomor_penjualan',
        'tanggal_penjualan',
        'total_penjualan',
        'dpp',
        'ppn',
        'pph_final',
        'tarif_ppn',
        'tarif_pph',
        'total_hpp',
        'keuntungan',
        'keterangan',
    ];

    protected $casts = [
        'tanggal_penjualan' => 'date',
        'total_penjualan' => 'decimal:2',
        'dpp' => 'decimal:2',
        'ppn' => 'decimal:2',
        'pph_final' => 'decimal:2',
        'tarif_ppn' => 'decimal:4',
        'tarif_pph' => 'decimal:4',
        'total_hpp' => 'decimal:2',
        'keuntungan' => 'decimal:2',
    ];

    public function pengguna()
    {
        return $this->belongsTo(User::class, 'pengguna_id');
    }

    public function detailPenjualan()
    {
        return $this->hasMany(DetailPenjualan::class, 'penjualan_id');
    }
}
