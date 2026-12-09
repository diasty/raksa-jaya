<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('penjualan', function (Blueprint $table) {
            // Nullable so historical rows keep unknown rates instead of receiving a false snapshot.
            $table->decimal('tarif_ppn', 7, 4)->nullable()->after('pph_final');
            $table->decimal('tarif_pph', 7, 4)->nullable()->after('tarif_ppn');
        });
    }

    public function down(): void
    {
        Schema::table('penjualan', function (Blueprint $table) {
            $table->dropColumn(['tarif_ppn', 'tarif_pph']);
        });
    }
};
