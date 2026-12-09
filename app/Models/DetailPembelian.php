<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DetailPembelian extends Model
{
    use HasFactory;

    protected $table = 'detail_pembelian';

    protected $fillable = [
        'pembelian_id',
        'produk_id',
        'jenis_barang',
        'nama_barang',
        'spesifikasi_barang',
        'jumlah',
        'harga_beli',
        'subtotal',
        'sisa_stok',
    ];

    protected $casts = [
        'harga_beli' => 'decimal:2',
        'subtotal' => 'decimal:2',
    ];

    public function pembelian()
    {
        return $this->belongsTo(Pembelian::class, 'pembelian_id');
    }

    public function produk()
    {
        return $this->belongsTo(Product::class, 'produk_id');
    }

    public function sumberPenjualan()
    {
        return $this->hasMany(
            DetailSumberPenjualan::class,
            'detail_pembelian_id'
        );
    }
}
