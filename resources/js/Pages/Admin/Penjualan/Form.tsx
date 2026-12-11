import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import { PageProps } from '@/types';
import { Link, useForm } from '@inertiajs/react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

type Spesifikasi = { label: string; value: string }[] | string | null;
type SumberPembelian = {
    detail_pembelian_id: number;
    nomor_pembelian: string | null;
    tanggal_pembelian: string | null;
    nama_pemasok: string | null;
    harga_beli_satuan: string;
    jumlah_awal: number;
    sisa_stok: number;
};
type BarangPersediaan = {
    id: string;
    jenis_barang: 'katalog' | 'khusus';
    produk_id: number | null;
    nama_barang: string | null;
    spesifikasi_barang: Spesifikasi;
    total_stok: number;
    sumber_pembelian: SumberPembelian[];
};
type AlokasiForm = { detail_pembelian_id: number; dipilih: boolean; jumlah_diambil: string };
type BarisForm = { persediaan_id: string; jumlah: string; harga_jual: string; sumber_pembelian: AlokasiForm[] };
type StateForm = { tanggal_penjualan: string; keterangan: string; items: BarisForm[] };

type Props = PageProps<{
    persediaan: BarangPersediaan[];
    pengaturanPajak: { tarif_ppn: string; tarif_pph: string };
    tanggalHariIni: string;
}>;

const formatRupiah = (nilai: number | bigint | string) => new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(typeof nilai === 'string' ? Number(nilai) || 0 : nilai);

function formatSpesifikasi(nilai: Spesifikasi): string {
    if (Array.isArray(nilai)) return nilai.map((item) => `${item.label}: ${item.value}`).join(' · ') || '—';
    return nilai || '—';
}

function bilanganBulat(nilai: string): bigint {
    return /^\d+$/.test(nilai) ? BigInt(nilai) : 0n;
}

function desimalKeSkala(nilai: string, skala: number): bigint {
    const cocok = nilai.trim().match(/^(\d+)(?:\.(\d+))?$/);
    if (!cocok) return 0n;
    const satuan = 10n ** BigInt(skala);
    const pecahan = (cocok[2] ?? '').padEnd(skala, '0').slice(0, skala);
    return BigInt(cocok[1]) * satuan + BigInt(pecahan || '0');
}

function bagiHalfUp(pembilang: bigint, penyebut: bigint): bigint {
    return (pembilang + penyebut / 2n) / penyebut;
}

function barisKosong(): BarisForm {
    return { persediaan_id: '', jumlah: '1', harga_jual: '', sumber_pembelian: [] };
}

export default function Form({ auth, flash, persediaan, pengaturanPajak, tanggalHariIni }: Props) {
    const { data, setData, post, processing, errors, transform } = useForm<StateForm>({
        tanggal_penjualan: tanggalHariIni,
        keterangan: '',
        items: [barisKosong()],
    });
    const [validasiLokal, setValidasiLokal] = useState<string[]>([]);
    const errorsByPath = errors as Record<string, string | undefined>;
    const barangById = useMemo(() => new Map(persediaan.map((barang) => [barang.id, barang])), [persediaan]);

    const ubahBaris = (index: number, perubahan: Partial<BarisForm>) => {
        const items = [...data.items];
        items[index] = { ...items[index], ...perubahan };
        setData('items', items);
        setValidasiLokal([]);
    };

    const pilihBarang = (index: number, id: string) => {
        const barang = barangById.get(id);
        ubahBaris(index, {
            persediaan_id: id,
            sumber_pembelian: barang?.sumber_pembelian.map((sumber) => ({
                detail_pembelian_id: sumber.detail_pembelian_id,
                dipilih: false,
                jumlah_diambil: '',
            })) ?? [],
        });
    };

    const tambahBarang = () => setData('items', [...data.items, barisKosong()]);
    const hapusBarang = (index: number) => setData('items', data.items.filter((_, posisi) => posisi !== index));

    const ringkasan = useMemo(() => {
        let totalPenjualan = 0n;
        let totalHpp = 0n;

        data.items.forEach((item) => {
            const jumlah = bilanganBulat(item.jumlah);
            totalPenjualan += bilanganBulat(item.harga_jual) * jumlah;
            item.sumber_pembelian.forEach((alokasi) => {
                if (!alokasi.dipilih) return;
                const sumber = barangById.get(item.persediaan_id)?.sumber_pembelian.find((baris) => baris.detail_pembelian_id === alokasi.detail_pembelian_id);
                if (!sumber) return;
                const hppDalamSen = desimalKeSkala(sumber.harga_beli_satuan, 2) * bilanganBulat(alokasi.jumlah_diambil);
                totalHpp += bagiHalfUp(hppDalamSen, 100n);
            });
        });

        const tarifPpnSkala = desimalKeSkala(pengaturanPajak.tarif_ppn, 4);
        const tarifPphSkala = desimalKeSkala(pengaturanPajak.tarif_pph, 4);
        const dpp = bagiHalfUp(totalPenjualan * 100n * 10000n, 100n * 10000n + tarifPpnSkala);
        const ppn = totalPenjualan - dpp;
        const pphFinal = bagiHalfUp(dpp * tarifPphSkala, 100n * 10000n);

        return { totalPenjualan, totalHpp, dpp, ppn, pphFinal, keuntungan: dpp - totalHpp - pphFinal };
    }, [barangById, data.items, pengaturanPajak.tarif_pph, pengaturanPajak.tarif_ppn]);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const pesan: string[] = [];
        const itemsPayload = data.items.map((item, index) => {
            const barang = barangById.get(item.persediaan_id);
            if (!barang) pesan.push(`Pilih barang untuk baris ${index + 1}.`);

            const jumlah = bilanganBulat(item.jumlah);
            const alokasiAktif = item.sumber_pembelian.filter((alokasi) => alokasi.dipilih);
            const totalDialokasikan = alokasiAktif.reduce((total, alokasi) => total + bilanganBulat(alokasi.jumlah_diambil), 0n);
            if (jumlah < 1n) pesan.push(`Jumlah barang pada baris ${index + 1} minimal 1.`);
            if (!item.harga_jual || bilanganBulat(item.harga_jual) < 1n) pesan.push(`Harga jual pada baris ${index + 1} wajib lebih dari 0.`);
            if (alokasiAktif.length === 0) pesan.push(`Pilih minimal satu sumber pembelian untuk baris ${index + 1}.`);
            if (totalDialokasikan !== jumlah) pesan.push(`Total alokasi sumber pada baris ${index + 1} harus sama dengan jumlah yang dijual.`);

            alokasiAktif.forEach((alokasi) => {
                const sumber = barang?.sumber_pembelian.find((baris) => baris.detail_pembelian_id === alokasi.detail_pembelian_id);
                const kuantitas = bilanganBulat(alokasi.jumlah_diambil);
                if (!kuantitas || kuantitas > BigInt(sumber?.sisa_stok ?? 0)) {
                    pesan.push(`Jumlah alokasi sumber pada baris ${index + 1} harus antara 1 dan stok tersedia.`);
                }
            });

            return {
                jenis_barang: barang?.jenis_barang,
                produk_id: barang?.jenis_barang === 'katalog' ? barang.produk_id : null,
                nama_barang: barang?.jenis_barang === 'khusus' ? barang.nama_barang : null,
                spesifikasi_barang: barang?.jenis_barang === 'khusus' ? barang.spesifikasi_barang : null,
                jumlah: item.jumlah,
                harga_jual: item.harga_jual,
                sumber_pembelian: alokasiAktif.map((alokasi) => ({
                    detail_pembelian_id: alokasi.detail_pembelian_id,
                    jumlah_diambil: alokasi.jumlah_diambil,
                })),
            };
        });

        if (pesan.length > 0) {
            setValidasiLokal(pesan);
            return;
        }

        setValidasiLokal([]);
        transform((form) => ({ ...form, items: itemsPayload }));
        post(route('admin.penjualan.store'));
    };

    return (
        <AdminLayout user={auth.user} title="Tambah Penjualan">
            <FlashMessage flash={flash} />
            <div className="mb-6">
                <Link href={route('admin.penjualan.index')} className="text-sm font-medium text-blue-700 hover:text-blue-900">← Kembali ke penjualan</Link>
                <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <p className="text-sm font-semibold text-blue-700">Transaksi baru</p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900">Tambah penjualan</h1>
                        <p className="mt-1 text-sm text-slate-500">Stok akan dialokasikan dari sumber pembelian yang dipilih.</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">Nomor dibuat otomatis saat disimpan</span>
                </div>
            </div>

            {persediaan.length === 0 && (
                <div className="mb-5 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <AlertCircle className="mt-0.5 shrink-0" size={18} />
                    <p>Belum ada stok tersedia untuk dijual. Tambahkan pembelian terlebih dahulu.</p>
                </div>
            )}
            {validasiLokal.length > 0 && (
                <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    <p className="font-semibold">Periksa kembali data penjualan:</p>
                    <ul className="mt-2 list-inside list-disc space-y-1">{validasiLokal.map((pesan, index) => <li key={`${index}-${pesan}`}>{pesan}</li>)}</ul>
                </div>
            )}

            <form onSubmit={submit} className="space-y-6">
                <section className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 sm:p-6">
                    <div>
                        <InputLabel htmlFor="tanggal_penjualan" value="Tanggal penjualan" />
                        <input id="tanggal_penjualan" type="date" required value={data.tanggal_penjualan} onChange={(event) => setData('tanggal_penjualan', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                        <InputError message={errors.tanggal_penjualan} className="mt-1" />
                    </div>
                    <div className="sm:col-span-2">
                        <InputLabel htmlFor="keterangan" value="Keterangan (opsional)" />
                        <textarea id="keterangan" rows={2} value={data.keterangan} onChange={(event) => setData('keterangan', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                        <InputError message={errors.keterangan} className="mt-1" />
                    </div>
                </section>

                <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">Detail barang</h2>
                            <p className="mt-1 text-sm text-slate-500">Satu barang dapat mengambil stok dari beberapa sumber pembelian.</p>
                        </div>
                        <button type="button" onClick={tambahBarang} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                            <Plus size={16} /> Tambah barang
                        </button>
                    </div>
                    <InputError message={errors.items} />

                    {data.items.map((item, index) => {
                        const barangDipilih = barangById.get(item.persediaan_id);
                        const totalAlokasi = item.sumber_pembelian.filter((alokasi) => alokasi.dipilih).reduce((total, alokasi) => total + (Number(alokasi.jumlah_diambil) || 0), 0);
                        const jumlah = Number(item.jumlah) || 0;
                        const alokasiCocok = totalAlokasi === jumlah;
                        const opsiBarang = persediaan.filter((barang) => barang.id === item.persediaan_id || !data.items.some((barisLain, indexLain) => indexLain !== index && barisLain.persediaan_id === barang.id));
                        let nomorAlokasi = 0;

                        return (
                            <article key={index} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                                <div className="flex items-start justify-between gap-3">
                                    <div><p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Barang {index + 1}</p><h3 className="mt-1 font-semibold text-slate-900">{barangDipilih?.nama_barang || 'Pilih barang dari persediaan'}</h3></div>
                                    {data.items.length > 1 && <button type="button" onClick={() => hapusBarang(index)} aria-label={`Hapus barang ${index + 1}`} className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-700"><Trash2 size={17} /></button>}
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="sm:col-span-2">
                                        <InputLabel htmlFor={`barang-${index}`} value="Barang dari persediaan" />
                                        <select id={`barang-${index}`} value={item.persediaan_id} onChange={(event) => pilihBarang(index, event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                                            <option value="">Pilih barang</option>
                                            {opsiBarang.map((barang) => <option key={barang.id} value={barang.id}>{barang.nama_barang} · {barang.jenis_barang === 'katalog' ? 'Katalog' : 'Khusus'} · stok {barang.total_stok.toLocaleString('id-ID')}</option>)}
                                        </select>
                                        <InputError message={errorsByPath[`items.${index}.produk_id`] || errorsByPath[`items.${index}.nama_barang`]} className="mt-1" />
                                    </div>
                                    {barangDipilih && (
                                        <>
                                            <div className="rounded-lg bg-slate-50 p-3">
                                                <p className="text-xs font-medium text-slate-500">Jenis barang</p>
                                                <p className="mt-1 text-sm font-semibold text-slate-800">{barangDipilih.jenis_barang === 'katalog' ? 'Katalog' : 'Khusus'}</p>
                                            </div>
                                            <div className="rounded-lg bg-slate-50 p-3">
                                                <p className="text-xs font-medium text-slate-500">Spesifikasi</p>
                                                <p className="mt-1 text-sm text-slate-700">{formatSpesifikasi(barangDipilih.spesifikasi_barang)}</p>
                                            </div>
                                        </>
                                    )}
                                    <div>
                                        <InputLabel htmlFor={`jumlah-${index}`} value="Jumlah dijual" />
                                        <input id={`jumlah-${index}`} type="number" min="1" step="1" value={item.jumlah} onChange={(event) => ubahBaris(index, { jumlah: event.target.value })} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                                        <InputError message={errorsByPath[`items.${index}.jumlah`]} className="mt-1" />
                                    </div>
                                    <div>
                                        <InputLabel htmlFor={`harga-jual-${index}`} value="Harga jual satuan (termasuk PPN)" />
                                        <div className="relative mt-1">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">Rp</span>
                                            <input id={`harga-jual-${index}`} type="number" min="1" step="1" inputMode="numeric" value={item.harga_jual} onChange={(event) => ubahBaris(index, { harga_jual: event.target.value })} className="block w-full rounded-lg border-slate-300 pl-10 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                                        </div>
                                        <InputError message={errorsByPath[`items.${index}.harga_jual`]} className="mt-1" />
                                    </div>
                                </div>

                                {barangDipilih && (
                                    <div>
                                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                            <div><h4 className="font-semibold text-slate-800">Sumber pembelian</h4><p className="mt-1 text-xs text-slate-500">Pilih satu atau beberapa sumber; harga beli dicatat per sumber.</p></div>
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${alokasiCocok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>Dialokasikan {totalAlokasi.toLocaleString('id-ID')} / {jumlah.toLocaleString('id-ID')}</span>
                                        </div>
                                        <InputError message={errorsByPath[`items.${index}.sumber_pembelian`]} className="mb-2" />
                                        <div className="space-y-3">
                                            {barangDipilih.sumber_pembelian.map((sumber) => {
                                                const posisi = item.sumber_pembelian.findIndex((alokasi) => alokasi.detail_pembelian_id === sumber.detail_pembelian_id);
                                                const alokasi = item.sumber_pembelian[posisi];
                                                const indexPayload = alokasi?.dipilih ? nomorAlokasi++ : -1;
                                                const aktifSebelum = item.sumber_pembelian.slice(0, posisi).filter((baris) => baris.dipilih).length;
                                                const errorJumlah = indexPayload >= 0 ? errorsByPath[`items.${index}.sumber_pembelian.${aktifSebelum}.jumlah_diambil`] : undefined;
                                                const errorSumber = indexPayload >= 0 ? errorsByPath[`items.${index}.sumber_pembelian.${indexPayload}.detail_pembelian_id`] : undefined;

                                                return (
                                                    <div key={sumber.detail_pembelian_id} className={`grid gap-3 rounded-lg border p-4 sm:grid-cols-[auto_1fr_170px] sm:items-center ${alokasi?.dipilih ? 'border-blue-200 bg-blue-50/40' : 'border-slate-200 bg-white'}`}>
                                                        <input type="checkbox" checked={alokasi?.dipilih ?? false} onChange={(event) => {
                                                            const sumberForm = [...item.sumber_pembelian];
                                                            sumberForm[posisi] = { ...sumberForm[posisi], dipilih: event.target.checked, jumlah_diambil: event.target.checked ? (sumberForm[posisi].jumlah_diambil || '1') : '' };
                                                            ubahBaris(index, { sumber_pembelian: sumberForm });
                                                        }} aria-label={`Gunakan sumber ${sumber.nomor_pembelian ?? sumber.detail_pembelian_id}`} className="rounded border-slate-300 text-blue-700 focus:ring-blue-600" />
                                                        <div className="min-w-0">
                                                            <p className="font-semibold text-slate-800">{sumber.nomor_pembelian || 'Pembelian'} <span className="font-normal text-slate-500">· {sumber.nama_pemasok || 'Pemasok tidak tersedia'}</span></p>
                                                            <p className="mt-1 text-xs text-slate-500">Harga beli {formatRupiah(sumber.harga_beli_satuan)} · sisa stok {sumber.sisa_stok.toLocaleString('id-ID')} unit</p>
                                                        </div>
                                                        <div>
                                                            <label htmlFor={`alokasi-${index}-${sumber.detail_pembelian_id}`} className="text-xs font-medium text-slate-600">Jumlah dari sumber</label>
                                                            <input id={`alokasi-${index}-${sumber.detail_pembelian_id}`} type="number" min="1" max={sumber.sisa_stok} step="1" disabled={!alokasi?.dipilih} value={alokasi?.jumlah_diambil ?? ''} onChange={(event) => {
                                                                const sumberForm = [...item.sumber_pembelian];
                                                                sumberForm[posisi] = { ...sumberForm[posisi], jumlah_diambil: event.target.value };
                                                                ubahBaris(index, { sumber_pembelian: sumberForm });
                                                            }} className="mt-1 block w-full rounded-lg border-slate-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500 disabled:bg-slate-100" />
                                                            {errorJumlah && <p className="mt-1 text-xs text-rose-600">{errorJumlah}</p>}
                                                        </div>
                                                        {errorSumber && <p className="text-xs text-rose-600 sm:col-span-3">{errorSumber}</p>}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                                    <span className="text-sm font-medium text-slate-600">Subtotal harga jual</span>
                                    <span className="font-bold text-slate-900">{formatRupiah(bilanganBulat(item.harga_jual) * bilanganBulat(item.jumlah))}</span>
                                </div>
                            </article>
                        );
                    })}
                </section>

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                        <h2 className="font-semibold text-slate-900">Ringkasan perhitungan</h2>
                        <p className="mt-1 text-sm text-slate-500">Pratinjau menggunakan tarif pajak aktif; nilai final dihitung kembali oleh server.</p>
                    </div>
                    <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
                        <Ringkasan label="Total penjualan termasuk PPN" nilai={ringkasan.totalPenjualan} kuat />
                        <Ringkasan label="DPP" nilai={ringkasan.dpp} />
                        <Ringkasan label={`PPN (${pengaturanPajak.tarif_ppn}%)`} nilai={ringkasan.ppn} />
                        <Ringkasan label="HPP" nilai={ringkasan.totalHpp} />
                        <Ringkasan label={`PPh Final (${pengaturanPajak.tarif_pph}%)`} nilai={ringkasan.pphFinal} />
                        <Ringkasan label="Keuntungan" nilai={ringkasan.keuntungan} kuat positif={ringkasan.keuntungan >= 0n} />
                    </div>
                    {errorsByPath.pengaturan_pajak && <p className="mx-5 mb-5 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 sm:mx-6">{errorsByPath.pengaturan_pajak}</p>}
                </section>

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <Link href={route('admin.penjualan.index')} className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">Batal</Link>
                    <button type="submit" disabled={processing || persediaan.length === 0} className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">
                        {processing ? 'Menyimpan…' : 'Simpan penjualan'}
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}

function Ringkasan({ label, nilai, kuat = false, positif = true }: { label: string; nilai: bigint; kuat?: boolean; positif?: boolean }) {
    return (
        <div className={`rounded-lg p-4 ${kuat ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-700'}`}>
            <p className={`text-xs font-medium ${kuat ? 'text-slate-300' : 'text-slate-500'}`}>{label}</p>
            <p className={`mt-2 text-lg font-bold ${kuat && positif ? 'text-white' : kuat ? 'text-rose-200' : 'text-slate-900'}`}>{formatRupiah(nilai)}</p>
        </div>
    );
}
