<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Pembelian;
use App\Models\Penjualan;
use Brick\Math\BigDecimal;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class LaporanOperasionalController extends Controller
{
    public function labaRugi(Request $request): Response
    {
        [$mulai, $akhir] = $this->periode($request);

        $jumlah = Penjualan::query()
            ->whereBetween('tanggal_penjualan', [$mulai, $akhir])
            ->selectRaw('COALESCE(SUM(dpp), 0) AS total_dpp')
            ->selectRaw('COALESCE(SUM(total_hpp), 0) AS total_hpp')
            ->selectRaw('COALESCE(SUM(pph_final), 0) AS total_pph_final')
            ->selectRaw('COUNT(*) AS jumlah_transaksi')
            ->first();

        $dpp = BigDecimal::of((string) ($jumlah->total_dpp ?? '0'));
        $hpp = BigDecimal::of((string) ($jumlah->total_hpp ?? '0'));
        $pphFinal = BigDecimal::of((string) ($jumlah->total_pph_final ?? '0'));

        $transaksi = Penjualan::query()
            ->whereBetween('tanggal_penjualan', [$mulai, $akhir])
            ->select([
                'id',
                'nomor_penjualan',
                'tanggal_penjualan',
                'dpp',
                'total_hpp',
                'pph_final',
            ])
            ->selectRaw('(dpp - total_hpp - pph_final) AS laba_setelah_pph')
            ->latest('tanggal_penjualan')
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Admin/Laporan/LabaRugi', [
            'ringkasan' => [
                'pendapatan' => $this->formatNilai($dpp),
                'hpp' => $this->formatNilai($hpp),
                'pph_final' => $this->formatNilai($pphFinal),
                'laba_bersih' => $this->formatNilai($dpp->minus($hpp)->minus($pphFinal)),
                'jumlah_transaksi' => (int) ($jumlah->jumlah_transaksi ?? 0),
            ],
            'transaksi' => $transaksi,
            'filter' => ['mulai' => $mulai, 'akhir' => $akhir],
        ]);
    }

    public function arusKas(Request $request): Response
    {
        [$mulai, $akhir] = $this->periode($request);

        $kasMasuk = DB::table('penjualan')
            ->whereBetween('tanggal_penjualan', [$mulai, $akhir])
            ->sum('total_penjualan');
        $jumlahPenjualan = DB::table('penjualan')
            ->whereBetween('tanggal_penjualan', [$mulai, $akhir])
            ->count();
        $kasKeluar = DB::table('pembelian')
            ->whereBetween('tanggal_pembelian', [$mulai, $akhir])
            ->sum('total_pembelian');
        $jumlahPembelian = DB::table('pembelian')
            ->whereBetween('tanggal_pembelian', [$mulai, $akhir])
            ->count();
        $pphFinal = DB::table('penjualan')
            ->whereBetween('tanggal_penjualan', [$mulai, $akhir])
            ->sum('pph_final');

        $masuk = BigDecimal::of((string) ($kasMasuk ?? '0'));
        $keluar = BigDecimal::of((string) ($kasKeluar ?? '0'));
        $kewajibanPph = BigDecimal::of((string) ($pphFinal ?? '0'));

        $transaksiPenjualan = Penjualan::query()
            ->whereBetween('tanggal_penjualan', [$mulai, $akhir])
            ->select(['id', 'nomor_penjualan', 'tanggal_penjualan', 'total_penjualan', 'ppn'])
            ->latest('tanggal_penjualan')
            ->latest('id')
            ->paginate(20, ['*'], 'halaman_penjualan')
            ->withQueryString();

        $transaksiPembelian = Pembelian::query()
            ->with('pemasok:id,nama_pemasok')
            ->whereBetween('tanggal_pembelian', [$mulai, $akhir])
            ->select(['id', 'pemasok_id', 'nomor_pembelian', 'tanggal_pembelian', 'total_pembelian'])
            ->latest('tanggal_pembelian')
            ->latest('id')
            ->paginate(20, ['*'], 'halaman_pembelian')
            ->withQueryString();

        return Inertia::render('Admin/Laporan/ArusKas', [
            'ringkasan' => [
                'kas_masuk' => $this->formatNilai($masuk),
                'kas_keluar' => $this->formatNilai($keluar),
                'arus_kas_bersih' => $this->formatNilai($masuk->minus($keluar)),
                'kewajiban_pph_final' => $this->formatNilai($kewajibanPph),
                'jumlah_penjualan' => $jumlahPenjualan,
                'jumlah_pembelian' => $jumlahPembelian,
            ],
            'transaksiPenjualan' => $transaksiPenjualan,
            'transaksiPembelian' => $transaksiPembelian,
            'filter' => ['mulai' => $mulai, 'akhir' => $akhir],
        ]);
    }

    /** @return array{0: string, 1: string} */
    private function periode(Request $request): array
    {
        $filter = $request->validate([
            'mulai' => ['nullable', 'date'],
            'akhir' => ['nullable', 'date', 'after_or_equal:mulai'],
        ]);

        return [
            $filter['mulai'] ?? now()->startOfMonth()->toDateString(),
            $filter['akhir'] ?? today()->toDateString(),
        ];
    }

    private function formatNilai(BigDecimal $nilai): string
    {
        return $nilai->toScale(2)->__toString();
    }
}
