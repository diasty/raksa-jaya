<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DetailPenjualan extends Model
{
    use HasFactory;

    protected $table = 'detail_penjualan';

   protected $fillable = [
    'penjualan_id',
    'produk_id',
    'jenis_barang',
    'nama_barang',
    'spesifikasi_barang',
    'jumlah',
    'harga_jual',
    'subtotal',
    ];

    protected $casts = [
        'harga_jual' => 'decimal:2',
        'subtotal' => 'decimal:2',
    ];

    public function penjualan()
    {
        return $this->belongsTo(Penjualan::class, 'penjualan_id');
    }

    public function produk()
    {
        return $this->belongsTo(Product::class, 'produk_id');
    }

    public function sumberPenjualan()
    {
        return $this->hasMany(
            DetailSumberPenjualan::class,
            'detail_penjualan_id'
        );
    }
}
