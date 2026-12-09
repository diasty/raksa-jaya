<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DetailSumberPenjualan extends Model
{
    use HasFactory;

    protected $table = 'detail_sumber_penjualan';

    protected $fillable = [
        'detail_penjualan_id',
        'detail_pembelian_id',
        'jumlah_diambil',
        'harga_beli_satuan',
        'subtotal_hpp',
    ];

    protected $casts = [
        'harga_beli_satuan' => 'decimal:2',
        'subtotal_hpp' => 'decimal:2',
    ];

    public function detailPenjualan()
    {
        return $this->belongsTo(
            DetailPenjualan::class,
            'detail_penjualan_id'
        );
    }

    public function detailPembelian()
    {
        return $this->belongsTo(
            DetailPembelian::class,
            'detail_pembelian_id'
        );
    }
}
