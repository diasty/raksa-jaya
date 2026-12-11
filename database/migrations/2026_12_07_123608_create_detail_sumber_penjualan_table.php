
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('detail_sumber_penjualan', function (Blueprint $table) {
            $table->id();

            $table->foreignId('detail_penjualan_id')
                ->constrained('detail_penjualan')
                ->restrictOnDelete();

            $table->foreignId('detail_pembelian_id')
                ->constrained('detail_pembelian')
                ->restrictOnDelete();

            $table->unsignedInteger('jumlah_diambil');
            $table->decimal('harga_beli_satuan', 15, 2);
            $table->decimal('subtotal_hpp', 15, 2);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('detail_sumber_penjualan');
    }
};
