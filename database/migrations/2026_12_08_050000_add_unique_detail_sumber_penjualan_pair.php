<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
return new class extends Migration
{
    private const NAMA_INDEKS = 'dsp_detail_penjualan_pembelian_unique';

    public function up(): void
    {
        $duplikat = DB::table('detail_sumber_penjualan')
            ->select('detail_penjualan_id', 'detail_pembelian_id')
            ->selectRaw('COUNT(*) as jumlah')
            ->groupBy('detail_penjualan_id', 'detail_pembelian_id')
            ->havingRaw('COUNT(*) > 1')
            ->limit(10)
            ->get();

        if ($duplikat->isNotEmpty()) {
            $pasangan = $duplikat
                ->map(fn ($baris) => "detail_penjualan_id={$baris->detail_penjualan_id}, detail_pembelian_id={$baris->detail_pembelian_id}")
                ->implode('; ');

            throw new RuntimeException(
                'Unique constraint tidak dapat ditambahkan karena ditemukan alokasi sumber duplikat: '.$pasangan
            );
        }

        Schema::table('detail_sumber_penjualan', function (Blueprint $table) {
            $table->unique(
                ['detail_penjualan_id', 'detail_pembelian_id'],
                self::NAMA_INDEKS,
            );
        });
    }

    public function down(): void
    {
        Schema::table('detail_sumber_penjualan', function (Blueprint $table) {
            $table->dropUnique(self::NAMA_INDEKS);
        });
    }
};
