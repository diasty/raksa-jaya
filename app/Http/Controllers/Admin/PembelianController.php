<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Pembelian;
use App\Models\Pemasok;
use App\Models\Product;
use Brick\Math\BigDecimal;
use Brick\Math\RoundingMode;
use Inertia\Inertia;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class PembelianController extends Controller
{
    private const BATAS_NOMINAL_RUPIAH = '9999999999999.99';

    // Menampilkan daftar pembelian
    public function index()
    {
        $pembelian = Pembelian::with(['pemasok', 'pengguna'])
            ->with(['detailPembelian' => fn ($query) => $query->with('produk')->withCount('sumberPenjualan')])
            ->latest()
            ->paginate(10);

        return Inertia::render('Admin/Pembelian/Index', [
            'pembelian' => $pembelian,
        ]);
    }

    // Menampilkan detail transaksi pembelian.
    public function show(Pembelian $pembelian)
    {
        $pembelian->load([
            'pemasok',
            'pengguna',
            'detailPembelian' => fn ($query) => $query->with('produk')->withCount('sumberPenjualan'),
        ]);

        return Inertia::render('Admin/Pembelian/Show', [
            'pembelian' => $pembelian,
            'sudahDigunakan' => $pembelian->detailPembelian->contains(fn ($detail) => $detail->sumber_penjualan_count > 0),
        ]);
    }

    // Menampilkan form tambah pembelian
    public function create()
    {
        $pemasok = Pemasok::orderBy('nama_pemasok')->get();

        // Mengambil produk katalog yang aktif
        $produk = Product::where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'brand', 'model']);

        return Inertia::render('Admin/Pembelian/Form', [
            'pemasok' => $pemasok,
            'produk' => $produk,
            'tanggalHariIni' => now()->toDateString(),
        ]);
    }

    // Menampilkan form edit jika detail belum dialokasikan ke penjualan.
    public function edit(Pembelian $pembelian)
    {
        $pembelian->load('detailPembelian.produk');
        $sudahDigunakan = $this->sudahDigunakanDalamPenjualan($pembelian);
        $pemasok = Pemasok::orderBy('nama_pemasok')->get();
        $produkLama = $pembelian->detailPembelian->pluck('produk_id')->filter()->all();
        $produk = Product::query()
            ->where(function ($query) use ($produkLama) {
                $query->where('is_active', true)->orWhereIn('id', $produkLama);
            })
            ->orderBy('name')
            ->get(['id', 'name', 'brand', 'model']);

        return Inertia::render('Admin/Pembelian/Form', [
            'pemasok' => $pemasok,
            'produk' => $produk,
            'tanggalHariIni' => now()->toDateString(),
            'pembelian' => $pembelian,
            'sudahDigunakan' => $sudahDigunakan,
        ]);
    }

    // Menyimpan transaksi pembelian
    public function store(Request $request)
    {
        $rules = [
            'pemasok_id' => 'required|exists:pemasok,id',
            'tanggal_pembelian' => 'required|date',
            'keterangan' => 'nullable|string',
            'items' => 'required|array|min:1',
        ];

        foreach ((array) $request->input('items', []) as $index => $item) {
            $item = is_array($item) ? $item : [];
            $jenisBarang = $item['jenis_barang'] ?? null;
            $rules["items.{$index}.jenis_barang"] = ['required', Rule::in(['katalog', 'khusus'])];
            $rules["items.{$index}.produk_id"] = $jenisBarang === 'katalog'
                ? ['required', 'integer', Rule::exists('products', 'id')->where('is_active', true)]
                : ['nullable'];
            $rules["items.{$index}.nama_barang"] = $jenisBarang === 'khusus'
                ? ['required', 'string', 'max:200']
                : ['nullable'];
            $rules["items.{$index}.spesifikasi_barang"] = ['nullable', 'string'];
            $rules["items.{$index}.jumlah"] = ['required', 'integer', 'min:1'];
            $rules["items.{$index}.harga_beli"] = [
                'required',
                'numeric',
                'decimal:0,2',
                'min:0.01',
                'max:'.self::BATAS_NOMINAL_RUPIAH,
            ];
        }

        $validated = $request->validate($rules);
        $nominal = $this->hitungNominalPembelian($validated['items']);

        DB::transaction(function () use ($validated, $nominal) {
            $pembelian = Pembelian::create([
                'pemasok_id' => $validated['pemasok_id'],
                'pengguna_id' => auth()->id(),
                'nomor_pembelian' => 'PB-' .
                    now()->format('YmdHis') . '-' .
                    Str::upper(Str::random(4)),
                'tanggal_pembelian' => $validated['tanggal_pembelian'],
                'total_pembelian' => $nominal['total'],
                'keterangan' => $validated['keterangan'] ?? null,
            ]);

            foreach ($validated['items'] as $index => $item) {
                $jenisBarang = $item['jenis_barang'];

                $pembelian->detailPembelian()->create([
                    'produk_id' => $jenisBarang === 'katalog'
                        ? $item['produk_id']
                        : null,

                    'jenis_barang' => $jenisBarang,

                    'nama_barang' => $jenisBarang === 'khusus'
                        ? $item['nama_barang']
                        : null,

                    'spesifikasi_barang' => $jenisBarang === 'khusus'
                        ? ($item['spesifikasi_barang'] ?? null)
                        : null,

                    'jumlah' => $item['jumlah'],
                    'harga_beli' => $item['harga_beli'],
                    'subtotal' => $nominal['subtotal'][$index],
                    'sisa_stok' => $item['jumlah'],
                ]);
            }
        });

        return redirect()
            ->route('admin.pembelian.index')
            ->with('success', 'Transaksi pembelian berhasil disimpan.');
    }

    // Memperbarui transaksi hanya jika semua detail belum dipakai dalam penjualan.
    public function update(Request $request, Pembelian $pembelian)
    {
        if ($this->sudahDigunakanDalamPenjualan($pembelian)) {
            return back()->with('error', 'Pembelian ini sudah digunakan dalam penjualan sehingga tidak dapat diedit. Riwayat stok dan HPP harus tetap terjaga.');
        }

        $produkLama = $pembelian->detailPembelian()->whereNotNull('produk_id')->pluck('produk_id')->all();
        $rules = [
            'pemasok_id' => ['required', 'exists:pemasok,id'],
            'tanggal_pembelian' => ['required', 'date'],
            'keterangan' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
        ];

        foreach ((array) $request->input('items', []) as $index => $item) {
            $item = is_array($item) ? $item : [];
            $jenisBarang = $item['jenis_barang'] ?? null;
            $rules["items.{$index}.jenis_barang"] = ['required', Rule::in(['katalog', 'khusus'])];
            $rules["items.{$index}.produk_id"] = $jenisBarang === 'katalog'
                ? ['required', 'integer', Rule::exists('products', 'id')->where(fn ($query) => $query->where('is_active', true)->orWhereIn('id', $produkLama))]
                : ['nullable'];
            $rules["items.{$index}.nama_barang"] = $jenisBarang === 'khusus'
                ? ['required', 'string', 'max:200']
                : ['nullable'];
            $rules["items.{$index}.spesifikasi_barang"] = ['nullable', 'string'];
            $rules["items.{$index}.jumlah"] = ['required', 'integer', 'min:1'];
            $rules["items.{$index}.harga_beli"] = [
                'required',
                'numeric',
                'decimal:0,2',
                'min:0.01',
                'max:'.self::BATAS_NOMINAL_RUPIAH,
            ];
        }

        $validated = $request->validate($rules);
        $nominal = $this->hitungNominalPembelian($validated['items']);

        $berhasil = DB::transaction(function () use ($validated, $pembelian, $nominal) {
            $pembelianTerkunci = Pembelian::query()->lockForUpdate()->findOrFail($pembelian->id);
            $pembelianTerkunci->detailPembelian()->lockForUpdate()->get();

            if ($this->sudahDigunakanDalamPenjualan($pembelianTerkunci)) {
                return false;
            }

            $pembelianTerkunci->update([
                'pemasok_id' => $validated['pemasok_id'],
                'tanggal_pembelian' => $validated['tanggal_pembelian'],
                'total_pembelian' => $nominal['total'],
                'keterangan' => $validated['keterangan'] ?? null,
            ]);

            $pembelianTerkunci->detailPembelian()->delete();
            foreach ($validated['items'] as $index => $item) {
                $jenisBarang = $item['jenis_barang'];

                $pembelianTerkunci->detailPembelian()->create([
                    'produk_id' => $jenisBarang === 'katalog' ? $item['produk_id'] : null,
                    'jenis_barang' => $jenisBarang,
                    'nama_barang' => $jenisBarang === 'khusus' ? $item['nama_barang'] : null,
                    'spesifikasi_barang' => $jenisBarang === 'khusus' ? ($item['spesifikasi_barang'] ?? null) : null,
                    'jumlah' => $item['jumlah'],
                    'harga_beli' => $item['harga_beli'],
                    'subtotal' => $nominal['subtotal'][$index],
                    'sisa_stok' => $item['jumlah'],
                ]);
            }

            return true;
        });

        if (! $berhasil) {
            return back()->with('error', 'Pembelian ini baru saja digunakan dalam penjualan sehingga tidak dapat diedit. Riwayat stok dan HPP harus tetap terjaga.');
        }

        return redirect()->route('admin.pembelian.show', $pembelian)->with('success', 'Transaksi pembelian berhasil diperbarui.');
    }

    // Menghapus transaksi beserta detail hanya jika belum dialokasikan ke penjualan.
    public function destroy(Pembelian $pembelian)
    {
        $berhasil = DB::transaction(function () use ($pembelian) {
            $pembelianTerkunci = Pembelian::query()->lockForUpdate()->findOrFail($pembelian->id);
            $pembelianTerkunci->detailPembelian()->lockForUpdate()->get();

            if ($this->sudahDigunakanDalamPenjualan($pembelianTerkunci)) {
                return false;
            }

            $pembelianTerkunci->detailPembelian()->delete();
            $pembelianTerkunci->delete();

            return true;
        });

        if (! $berhasil) {
            return redirect()->route('admin.pembelian.index')->with('error', 'Pembelian tidak dapat dihapus karena stoknya sudah digunakan dalam penjualan. Riwayat HPP dan stok harus tetap terjaga.');
        }

        return redirect()->route('admin.pembelian.index')->with('success', 'Transaksi pembelian berhasil dihapus.');
    }

    private function sudahDigunakanDalamPenjualan(Pembelian $pembelian): bool
    {
        return $pembelian->detailPembelian()
            ->whereHas('sumberPenjualan')
            ->exists();
    }

    /** Hitung nominal uang dengan presisi desimal yang sama dengan DECIMAL(15,2). */
    private function hitungNominalPembelian(array $items): array
    {
        $batasNominal = BigDecimal::of(self::BATAS_NOMINAL_RUPIAH);
        $total = BigDecimal::zero();
        $subtotalPerItem = [];

        foreach ($items as $index => $item) {
            $subtotal = BigDecimal::of((string) $item['harga_beli'])
                ->multipliedBy((string) $item['jumlah'])
                ->toScale(2, RoundingMode::HALF_UP);

            if ($subtotal->compareTo($batasNominal) > 0) {
                throw ValidationException::withMessages([
                    "items.{$index}.harga_beli" => 'Subtotal barang tidak boleh melebihi kapasitas nominal database.',
                ]);
            }

            $subtotalPerItem[$index] = $subtotal->toScale(2)->__toString();
            $total = $total->plus($subtotal);

            if ($total->compareTo($batasNominal) > 0) {
                throw ValidationException::withMessages([
                    'items' => 'Total pembelian tidak boleh melebihi kapasitas nominal database.',
                ]);
            }
        }

        return [
            'subtotal' => $subtotalPerItem,
            'total' => $total->toScale(2)->__toString(),
        ];
    }
}
