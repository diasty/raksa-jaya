<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PengaturanPajak;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PengaturanPajakController extends Controller
{
    public function index(): Response
    {
        $pengaturanPajak = PengaturanPajak::query()
            ->with('pengubah:id,name')
            ->where('kunci', PengaturanPajak::KUNCI_AKTIF)
            ->firstOrFail();

        return Inertia::render('Admin/PengaturanPajak/Index', [
            'pengaturanPajak' => $pengaturanPajak,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'tarif_ppn' => ['required', 'numeric', 'decimal:0,4', 'min:0', 'max:100'],
            'tarif_pph' => ['required', 'numeric', 'decimal:0,4', 'min:0', 'max:100'],
        ]);

        DB::transaction(function () use ($request, $validated) {
            $pengaturanPajak = PengaturanPajak::query()
                ->where('kunci', PengaturanPajak::KUNCI_AKTIF)
                ->lockForUpdate()
                ->firstOrFail();

            $pengaturanPajak->update([
                'tarif_ppn' => $validated['tarif_ppn'],
                'tarif_pph' => $validated['tarif_pph'],
                'diubah_oleh' => $request->user()->id,
            ]);
        });

        return redirect()
            ->route('admin.pengaturan-pajak.index')
            ->with('success', 'Pengaturan tarif pajak berhasil diperbarui. Tarif baru berlaku untuk transaksi berikutnya.');
    }
}
