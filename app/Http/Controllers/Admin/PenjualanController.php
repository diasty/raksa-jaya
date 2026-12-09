<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DetailPembelian;
use App\Models\Penjualan;
use App\Models\PengaturanPajak;
use Brick\Math\BigDecimal;
use Brick\Math\RoundingMode;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PenjualanController extends Controller
{
    private const BATAS_NILAI_RUPIAH = 9999999999999;

    public function index(Request $request): Response
    {
        $cari = trim((string) $request->query('cari', ''));

        $query = Penjualan::query()
            ->with('pengguna:id,name')
            ->withCount('detailPenjualan');

        if ($cari !== '') {
            $query->where(function ($builder) use ($cari) {
                $builder->where('nomor_penjualan', 'like', "%{$cari}%")
                    ->orWhere('keterangan', 'like', "%{$cari}%");
            });
        }

        $penjualan = $query
            ->latest('tanggal_penjualan')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Penjualan/Index', [
            'penjualan' => $penjualan,
            'filter' => ['cari' => $cari],
        ]);
    }

    public function create(): Response
    {
        $pengaturanPajak = PengaturanPajak::query()
            ->where('kunci', PengaturanPajak::KUNCI_AKTIF)
            ->firstOrFail();

        return Inertia::render('Admin/Penjualan/Form', [
            'persediaan' => $this->persediaanTersedia(),
            'pengaturanPajak' => [
                'tarif_ppn' => $pengaturanPajak->tarif_ppn,
                'tarif_pph' => $pengaturanPajak->tarif_pph,
            ],
            'tanggalHariIni' => today()->toDateString(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validasiTransaksi($request);
        $this->pastikanIdentitasBarangUnik($validated['items']);

        $penjualan = DB::transaction(function () use ($validated, $request) {
            $pengaturanPajak = PengaturanPajak::query()
                ->where('kunci', PengaturanPajak::KUNCI_AKTIF)
                ->lockForUpdate()
                ->first();

            if (! $pengaturanPajak) {
                throw ValidationException::withMessages([
                    'pengaturan_pajak' => 'Pengaturan tarif pajak aktif belum tersedia.',
                ]);
            }

            $tarifPpn = BigDecimal::of((string) $pengaturanPajak->tarif_ppn);
            $tarifPph = BigDecimal::of((string) $pengaturanPajak->tarif_pph);

            $batasTarif = BigDecimal::of('100');
            if (
                $tarifPpn->compareTo('0') < 0 || $tarifPpn->compareTo($batasTarif) > 0
                || $tarifPph->compareTo('0') < 0 || $tarifPph->compareTo($batasTarif) > 0
            ) {
                throw ValidationException::withMessages([
                    'pengaturan_pajak' => 'Tarif PPN atau PPh pada pengaturan aktif berada di luar rentang yang dapat digunakan.',
                ]);
            }

            $alokasiDiminta = collect($validated['items'])
                ->flatMap(fn (array $item) => $item['sumber_pembelian'])
                ->values();
            $idSumber = $alokasiDiminta
                ->pluck('detail_pembelian_id')
                ->map(fn ($id) => (int) $id)
                ->unique()
                ->sort()
                ->values();

            /** @var EloquentCollection<int, DetailPembelian> $sumberTerkunci */
            $sumberTerkunci = DetailPembelian::query()
                ->whereIn('id', $idSumber)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $barisSiapDisimpan = [];
            $totalPenjualan = BigDecimal::zero();
            $totalHpp = BigDecimal::zero();
            $batasNilai = BigDecimal::of((string) self::BATAS_NILAI_RUPIAH);

            foreach ($validated['items'] as $index => $item) {
                $jumlahDialokasikan = 0;
                $subtotalHppBarang = BigDecimal::zero();
                $alokasiBarang = [];

                foreach ($item['sumber_pembelian'] as $indexSumber => $alokasi) {
                    $idDetailPembelian = (int) $alokasi['detail_pembelian_id'];
                    $jumlahDiambil = (int) $alokasi['jumlah_diambil'];
                    $sumber = $sumberTerkunci->get($idDetailPembelian);

                    if (! $sumber) {
                        throw ValidationException::withMessages([
                            "items.{$index}.sumber_pembelian.{$indexSumber}.detail_pembelian_id" => 'Sumber stok tidak ditemukan atau sudah tidak tersedia.',
                        ]);
                    }

                    if (! $this->sumberSesuaiBarang($sumber, $item)) {
                        throw ValidationException::withMessages([
                            "items.{$index}.sumber_pembelian.{$indexSumber}.detail_pembelian_id" => 'Sumber pembelian tidak cocok dengan identitas barang yang dipilih.',
                        ]);
                    }

                    if ($jumlahDiambil > $sumber->sisa_stok) {
                        throw ValidationException::withMessages([
                            "items.{$index}.sumber_pembelian.{$indexSumber}.jumlah_diambil" => 'Jumlah alokasi melebihi sisa stok sumber pembelian.',
                        ]);
                    }

                    $subtotalHppSumber = BigDecimal::of((string) $sumber->harga_beli)
                        ->multipliedBy($jumlahDiambil)
                        ->toScale(0, RoundingMode::HALF_UP);
                    $jumlahDialokasikan += $jumlahDiambil;
                    $subtotalHppBarang = $subtotalHppBarang->plus($subtotalHppSumber);
                    $alokasiBarang[] = [
                        'sumber' => $sumber,
                        'jumlah_diambil' => $jumlahDiambil,
                        'subtotal_hpp' => $subtotalHppSumber,
                    ];
                }

                if ($jumlahDialokasikan !== (int) $item['jumlah']) {
                    throw ValidationException::withMessages([
                        "items.{$index}.sumber_pembelian" => 'Jumlah dari seluruh sumber harus sama dengan jumlah barang yang dijual.',
                    ]);
                }

                $subtotalJual = BigDecimal::of((string) $item['harga_jual'])
                    ->multipliedBy((int) $item['jumlah'])
                    ->toScale(0, RoundingMode::HALF_UP);
                if ($subtotalJual->compareTo($batasNilai) > 0 || $subtotalHppBarang->compareTo($batasNilai) > 0) {
                    throw ValidationException::withMessages([
                        "items.{$index}.harga_jual" => 'Nilai subtotal melebihi kapasitas kolom transaksi.',
                    ]);
                }

                $totalPenjualan = $totalPenjualan->plus($subtotalJual);
                $totalHpp = $totalHpp->plus($subtotalHppBarang);
                $barisSiapDisimpan[] = [
                    'data' => $item,
                    'subtotal' => $subtotalJual,
                    'alokasi' => $alokasiBarang,
                ];
            }

            if ($totalPenjualan->compareTo($batasNilai) > 0 || $totalHpp->compareTo($batasNilai) > 0) {
                throw ValidationException::withMessages([
                    'items' => 'Total penjualan atau HPP melebihi kapasitas kolom transaksi.',
                ]);
            }

            $dpp = $totalPenjualan
                ->multipliedBy(100)
                ->dividedBy(BigDecimal::of(100)->plus($tarifPpn), 0, RoundingMode::HALF_UP);
            $ppn = $totalPenjualan->minus($dpp);
            $pphFinal = $dpp
                ->multipliedBy($tarifPph)
                ->dividedBy(100, 0, RoundingMode::HALF_UP);
            $keuntungan = $dpp->minus($totalHpp)->minus($pphFinal);

            $tanggal = $validated['tanggal_penjualan'];
            $penjualan = Penjualan::create([
                'pengguna_id' => $request->user()->id,
                'nomor_penjualan' => 'PJ-'.str_replace('-', '', substr($tanggal, 0, 7)).'-'.Str::upper(Str::random(8)),
                'tanggal_penjualan' => $tanggal,
                'total_penjualan' => $this->formatNilaiRupiah($totalPenjualan),
                'dpp' => $this->formatNilaiRupiah($dpp),
                'ppn' => $this->formatNilaiRupiah($ppn),
                'pph_final' => $this->formatNilaiRupiah($pphFinal),
                'tarif_ppn' => $tarifPpn->toScale(4)->__toString(),
                'tarif_pph' => $tarifPph->toScale(4)->__toString(),
                'total_hpp' => $this->formatNilaiRupiah($totalHpp),
                'keuntungan' => $this->formatNilaiRupiah($keuntungan),
                'keterangan' => $validated['keterangan'] ?? null,
            ]);

            // Setiap penjualan yang berhasil dicatat dianggap lunas dan diterima penuh pada tanggal transaksi.
            // Modul ini tidak mencatat pembayaran terpisah; tanggal dan nilai penjualan menjadi dasar arus kas.
            foreach ($barisSiapDisimpan as $baris) {
                $item = $baris['data'];
                $detailPenjualan = $penjualan->detailPenjualan()->create([
                    'produk_id' => $item['jenis_barang'] === 'katalog' ? (int) $item['produk_id'] : null,
                    'jenis_barang' => $item['jenis_barang'],
                    'nama_barang' => $item['jenis_barang'] === 'khusus' ? $item['nama_barang'] : null,
                    'spesifikasi_barang' => $item['jenis_barang'] === 'khusus' ? ($item['spesifikasi_barang'] ?? null) : null,
                    'jumlah' => $item['jumlah'],
                    'harga_jual' => $item['harga_jual'],
                    'subtotal' => $this->formatNilaiRupiah($baris['subtotal']),
                ]);

                foreach ($baris['alokasi'] as $alokasi) {
                    /** @var DetailPembelian $sumber */
                    $sumber = $alokasi['sumber'];
                    $detailPenjualan->sumberPenjualan()->create([
                        'detail_pembelian_id' => $sumber->id,
                        'jumlah_diambil' => $alokasi['jumlah_diambil'],
                        'harga_beli_satuan' => $sumber->harga_beli,
                        'subtotal_hpp' => $this->formatNilaiRupiah($alokasi['subtotal_hpp']),
                    ]);

                    $sumber->sisa_stok -= $alokasi['jumlah_diambil'];
                    $sumber->save();
                }
            }

            return $penjualan;
        }, 3);

        return redirect()
            ->route('admin.penjualan.show', $penjualan)
            ->with('success', 'Transaksi penjualan berhasil disimpan dan dianggap lunas.');
    }

    public function show(Penjualan $penjualan): Response
    {
        $penjualan->load([
            'pengguna:id,name',
            'detailPenjualan.produk:id,name,specifications',
            'detailPenjualan.sumberPenjualan.detailPembelian.pembelian.pemasok',
        ]);

        return Inertia::render('Admin/Penjualan/Show', [
            'penjualan' => $penjualan,
        ]);
    }

    private function validasiTransaksi(Request $request): array
    {
        $rules = [
            'tanggal_penjualan' => ['required', 'date'],
            'keterangan' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
        ];

        foreach ((array) $request->input('items', []) as $index => $item) {
            $item = is_array($item) ? $item : [];
            $jenisBarang = $item['jenis_barang'] ?? null;

            $rules["items.{$index}.jenis_barang"] = ['required', Rule::in(['katalog', 'khusus'])];
            $rules["items.{$index}.produk_id"] = $jenisBarang === 'katalog'
                ? ['required', 'integer', Rule::exists('products', 'id')]
                : ['nullable'];
            $rules["items.{$index}.nama_barang"] = $jenisBarang === 'khusus'
                ? ['required', 'string', 'max:200']
                : ['nullable'];
            $rules["items.{$index}.spesifikasi_barang"] = ['nullable', 'string'];
            $rules["items.{$index}.jumlah"] = ['required', 'integer', 'min:1', 'max:4294967295'];
            $rules["items.{$index}.harga_jual"] = ['required', 'integer', 'min:1', 'max:'.self::BATAS_NILAI_RUPIAH];
            $rules["items.{$index}.sumber_pembelian"] = ['required', 'array', 'min:1'];

            foreach ((array) ($item['sumber_pembelian'] ?? []) as $indexSumber => $alokasi) {
                $rules["items.{$index}.sumber_pembelian.{$indexSumber}.detail_pembelian_id"] = ['required', 'integer', 'distinct'];
                $rules["items.{$index}.sumber_pembelian.{$indexSumber}.jumlah_diambil"] = ['required', 'integer', 'min:1', 'max:4294967295'];
            }
        }

        return $request->validate($rules);
    }

    private function pastikanIdentitasBarangUnik(array $items): void
    {
        $identitasTerpakai = [];
        $sumberTerpakai = [];

        foreach ($items as $index => $item) {
            $identitas = $item['jenis_barang'] === 'katalog'
                ? 'katalog:'.(int) $item['produk_id']
                : 'khusus:'.hash('sha256', json_encode([
                    $item['nama_barang'],
                    $item['spesifikasi_barang'] ?? null,
                ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

            if (isset($identitasTerpakai[$identitas])) {
                throw ValidationException::withMessages([
                    "items.{$index}.jenis_barang" => 'Barang yang sama hanya boleh dicatat satu kali. Gabungkan jumlah dan alokasi sumbernya pada satu baris.',
                ]);
            }

            $identitasTerpakai[$identitas] = true;

            foreach ($item['sumber_pembelian'] as $indexSumber => $alokasi) {
                $idSumber = (int) $alokasi['detail_pembelian_id'];
                if (isset($sumberTerpakai[$idSumber])) {
                    throw ValidationException::withMessages([
                        "items.{$index}.sumber_pembelian.{$indexSumber}.detail_pembelian_id" => 'Sumber pembelian yang sama hanya boleh dialokasikan satu kali dalam transaksi.',
                    ]);
                }

                $sumberTerpakai[$idSumber] = true;
            }
        }
    }

    private function sumberSesuaiBarang(DetailPembelian $sumber, array $item): bool
    {
        if ($item['jenis_barang'] === 'katalog') {
            return $sumber->jenis_barang === 'katalog'
                && (int) $sumber->produk_id === (int) $item['produk_id'];
        }

        return $sumber->jenis_barang === 'khusus'
            && $sumber->nama_barang === $item['nama_barang']
            && $sumber->spesifikasi_barang === ($item['spesifikasi_barang'] ?? null);
    }

    private function formatNilaiRupiah(BigDecimal $nilai): string
    {
        return $nilai->toScale(2)->__toString();
    }

    private function persediaanTersedia(): array
    {
        $detailPembelian = DetailPembelian::query()
            ->with([
                'produk:id,name,specifications',
                'pembelian:id,pemasok_id,nomor_pembelian,tanggal_pembelian',
                'pembelian.pemasok:id,nama_pemasok',
            ])
            ->where('sisa_stok', '>', 0)
            ->orderBy('id')
            ->get();

        $kelompok = [];

        foreach ($detailPembelian as $detail) {
            $jenisBarang = $detail->jenis_barang ?: 'katalog';
            $identitas = $jenisBarang === 'katalog'
                ? 'katalog:'.(int) $detail->produk_id
                : 'khusus:'.hash('sha256', json_encode([
                    $detail->nama_barang,
                    $detail->spesifikasi_barang,
                ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

            if (! isset($kelompok[$identitas])) {
                $kelompok[$identitas] = [
                    'id' => $identitas,
                    'jenis_barang' => $jenisBarang,
                    'produk_id' => $jenisBarang === 'katalog' ? (int) $detail->produk_id : null,
                    'nama_barang' => $jenisBarang === 'katalog' ? $detail->produk?->name : $detail->nama_barang,
                    'spesifikasi_barang' => $jenisBarang === 'katalog'
                        ? ($detail->produk?->specifications ?? [])
                        : $detail->spesifikasi_barang,
                    'total_stok' => 0,
                    'sumber_pembelian' => [],
                ];
            }

            $kelompok[$identitas]['total_stok'] += (int) $detail->sisa_stok;
            $kelompok[$identitas]['sumber_pembelian'][] = [
                'detail_pembelian_id' => $detail->id,
                'nomor_pembelian' => $detail->pembelian?->nomor_pembelian,
                'tanggal_pembelian' => $detail->pembelian?->tanggal_pembelian?->format('Y-m-d'),
                'nama_pemasok' => $detail->pembelian?->pemasok?->nama_pemasok,
                'harga_beli_satuan' => $detail->harga_beli,
                'jumlah_awal' => (int) $detail->jumlah,
                'sisa_stok' => (int) $detail->sisa_stok,
            ];
        }

        return array_values($kelompok);
    }
}
