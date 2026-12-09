php artisan migrate<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('detail_penjualan', function (Blueprint $table) {
            $table->unsignedBigInteger('produk_id')
                ->nullable()
                ->change();

            $table->string('jenis_barang', 20)
                ->default('katalog')
                ->after('produk_id');

            $table->string('nama_barang', 200)
                ->nullable()
                ->after('jenis_barang');

            $table->text('spesifikasi_barang')
                ->nullable()
                ->after('nama_barang');
        });
    }

    public function down(): void
    {
        Schema::table('detail_penjualan', function (Blueprint $table) {
            $table->dropColumn([
                'jenis_barang',
                'nama_barang',
                'spesifikasi_barang',
            ]);

            $table->unsignedBigInteger('produk_id')
                ->nullable(false)
                ->change();
        });
    }
};
