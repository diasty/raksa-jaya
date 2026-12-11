<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DetailPembelian;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Validation\Rule;

class PersediaanController extends Controller
{
    // Menampilkan daftar persediaan barang
    public function index(Request $request)
    {
        $cari = trim((string) $request->query('cari', ''));
        $stokPerJenis = $this->queryStokTerkelompok($cari)
            ->with('produk:id,name,specifications')
            ->orderBy('jenis_barang')
            ->orderBy('nama_barang')
            ->paginate(15)
            ->withQueryString();

        $totalUnit = $this->queryDetailTersedia($cari)->sum('sisa_stok');

        return Inertia::render('Admin/Persediaan/Index', [
            'stok' => $stokPerJenis,
            'ringkasan' => [
                'jumlah_jenis_barang' => $stokPerJenis->total(),
                'total_unit' => (int) $totalUnit,
            ],
            'filter' => ['cari' => $cari],
        ]);
    }

    // Menampilkan sumber pembelian tanpa menggabungkan harga antartransaksi.
    public function detail(Request $request)
    {
        $data = $request->validate([
            'jenis_barang' => ['required', Rule::in(['katalog', 'khusus'])],
            'produk_id' => ['required_if:jenis_barang,katalog', 'nullable', 'integer', Rule::exists('products', 'id')],
            'nama_barang' => ['required_if:jenis_barang,khusus', 'nullable', 'string', 'max:200'],
            'spesifikasi_barang' => ['nullable', 'string'],
        ]);

        $query = DetailPembelian::query()->with(['pembelian.pemasok', 'produk']);

        if ($data['jenis_barang'] === 'katalog') {
            $query->where('produk_id', $data['produk_id']);
        } else {
            $query->where('nama_barang', $data['nama_barang'])
                ->where('spesifikasi_barang', $data['spesifikasi_barang'] ?? null);
        }

        $detailPembelian = $query->orderByDesc('id')->get();

        abort_if($detailPembelian->isEmpty(), 404);

        $detailPertama = $detailPembelian->first();
        $barang = [
            'jenis_barang' => $data['jenis_barang'],
            'nama_barang' => $data['jenis_barang'] === 'katalog'
                ? $detailPertama->produk?->name
                : $detailPertama->nama_barang,
            'spesifikasi_barang' => $data['jenis_barang'] === 'katalog'
                ? ($detailPertama->produk?->specifications ?? [])
                : $detailPertama->spesifikasi_barang,
        ];

        return Inertia::render('Admin/Persediaan/Detail', [
            'barang' => $barang,
            'sumberPembelian' => $detailPembelian,
        ]);
    }

    private function queryStokTerkelompok(string $cari): Builder
    {
        return $this->queryDetailTersedia($cari)
            ->selectRaw("jenis_barang,
                CASE WHEN jenis_barang = 'katalog' THEN produk_id ELSE NULL END AS produk_id,
                CASE WHEN jenis_barang = 'khusus' THEN nama_barang ELSE NULL END AS nama_barang,
                CASE WHEN jenis_barang = 'khusus' THEN spesifikasi_barang ELSE NULL END AS spesifikasi_barang,
                SUM(sisa_stok) AS total_stok")
            ->groupByRaw("jenis_barang,
                CASE WHEN jenis_barang = 'katalog' THEN produk_id ELSE NULL END,
                CASE WHEN jenis_barang = 'khusus' THEN nama_barang ELSE NULL END,
                CASE WHEN jenis_barang = 'khusus' THEN spesifikasi_barang ELSE NULL END");
    }

    private function queryDetailTersedia(string $cari): Builder
    {
        return DetailPembelian::query()
            ->where('sisa_stok', '>', 0)
            ->when($cari !== '', function (Builder $query) use ($cari) {
                $query->where(function (Builder $query) use ($cari) {
                    $query->where('nama_barang', 'like', "%{$cari}%")
                        ->orWhere('spesifikasi_barang', 'like', "%{$cari}%")
                        ->orWhereHas('produk', fn (Builder $produk) => $produk->where('name', 'like', "%{$cari}%"));
                });
            });
    }
}
