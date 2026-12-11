<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pengaturan_pajak', function (Blueprint $table) {
            $table->id();
            // The unique active key makes this a single current configuration row.
            $table->string('kunci', 16)->default('aktif')->unique();
            $table->decimal('tarif_ppn', 7, 4);
            $table->decimal('tarif_pph', 7, 4);
            $table->foreignId('diubah_oleh')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        $waktu = now();
        DB::table('pengaturan_pajak')->insert([
            'kunci' => 'aktif',
            'tarif_ppn' => 11.0000,
            'tarif_pph' => 0.5000,
            'diubah_oleh' => null,
            'created_at' => $waktu,
            'updated_at' => $waktu,
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('pengaturan_pajak');
    }
};
