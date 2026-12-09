import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import { PageProps } from '@/types';
import { Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type BarangPembelian = {
    jenis_barang: 'katalog' | 'khusus';
    produk_id: string;
    nama_barang: string;
    spesifikasi_barang: string;
    jumlah: string;
    harga_beli: string;
};

type FormProps = Omit<PageProps<{
    pemasok: { id: number; nama_pemasok: string }[];
    produk: { id: number; name: string; brand: string | null; model: string | null }[];
    tanggalHariIni: string;
    pembelian?: {
        id: number;
        pemasok_id: number;
        tanggal_pembelian: string;
        keterangan: string | null;
        detail_pembelian: {
            jenis_barang: 'katalog' | 'khusus';
            produk_id: number | null;
            nama_barang: string | null;
            spesifikasi_barang: string | null;
            jumlah: number;
            harga_beli: string;
        }[];
    } | null;
    sudahDigunakan?: boolean;
}>, 'flash'> & { flash?: { success?: string; error?: string } };

const barangKosong = (): BarangPembelian => ({
    jenis_barang: 'katalog', produk_id: '', nama_barang: '', spesifikasi_barang: '', jumlah: '1', harga_beli: '',
});

const rupiah = (nilai: number) => new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
}).format(nilai || 0);

export default function Form({ auth, flash, pemasok, produk, tanggalHariIni, pembelian = null, sudahDigunakan = false }: FormProps) {
    const { data, setData, post, put, processing, errors } = useForm({
        pemasok_id: pembelian?.pemasok_id.toString() ?? '',
        tanggal_pembelian: pembelian?.tanggal_pembelian.split('T')[0] ?? tanggalHariIni,
        keterangan: pembelian?.keterangan ?? '',
        items: pembelian?.detail_pembelian.map((detail) => ({
            jenis_barang: detail.jenis_barang,
            produk_id: detail.produk_id?.toString() ?? '',
            nama_barang: detail.nama_barang ?? '',
            spesifikasi_barang: detail.spesifikasi_barang ?? '',
            jumlah: detail.jumlah.toString(),
            harga_beli: detail.harga_beli,
        })) ?? [barangKosong()],
    });

    const ubahBarang = (index: number, kolom: keyof BarangPembelian, nilai: string) => {
        const items = [...data.items];
        items[index] = { ...items[index], [kolom]: nilai };
        setData('items', items);
    };

    const tambahBarang = () => setData('items', [...data.items, barangKosong()]);
    const hapusBarang = (index: number) => setData('items', data.items.filter((_, posisi) => posisi !== index));
    const subtotal = (barang: BarangPembelian) => Number(barang.jumlah || 0) * Number(barang.harga_beli || 0);
    const total = data.items.reduce((jumlah, barang) => jumlah + subtotal(barang), 0);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (pembelian) {
            put(route('admin.pembelian.update', pembelian.id));
        } else {
            post(route('admin.pembelian.store'));
        }
    };

    const errorItem = (index: number, kolom: keyof BarangPembelian) =>
        (errors as Record<string, string | undefined>)[`items.${index}.${kolom}`];

    return (
        <AdminLayout user={auth.user} title={pembelian ? 'Edit pembelian' : 'Tambah pembelian'}>
            <FlashMessage flash={flash} />
            {flash?.error && <div role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{flash.error}</div>}
            <div className="mb-6">
                <Link href={route('admin.pembelian.index')} className="text-sm font-medium text-blue-700">← Kembali ke pembelian</Link>
                <h1 className="mt-3 text-2xl font-bold text-slate-900">{pembelian ? `Edit pembelian ${pembelian.id}` : 'Tambah pembelian'}</h1>
                <p className="mt-1 text-sm text-slate-500">Catat satu pemasok dan satu atau beberapa barang dalam transaksi.</p>
            </div>
            {pemasok.length === 0 && (
                <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Belum ada pemasok. Tambahkan data pemasok terlebih dahulu.</div>
            )}
            {sudahDigunakan && (
                <div role="alert" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    Pembelian ini sudah memiliki detail yang dialokasikan ke penjualan. Transaksi tidak dapat diedit karena perubahan dapat merusak riwayat HPP dan stok.
                    <div className="mt-3"><Link href={route('admin.pembelian.show', pembelian?.id)} className="font-semibold underline">Lihat detail pembelian</Link></div>
                </div>
            )}
            <form onSubmit={submit} className="space-y-6">
                <fieldset disabled={sudahDigunakan} className="space-y-6 disabled:opacity-70">
                <section className="grid gap-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2">
                    <div>
                        <InputLabel htmlFor="pemasok_id" value="Pemasok" />
                        <select id="pemasok_id" value={data.pemasok_id} onChange={(event) => setData('pemasok_id', event.target.value)} required className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                            <option value="">Pilih pemasok</option>
                            {pemasok.map((item) => <option key={item.id} value={item.id}>{item.nama_pemasok}</option>)}
                        </select>
                        <InputError message={errors.pemasok_id} className="mt-1" />
                    </div>
                    <div>
                        <InputLabel htmlFor="tanggal_pembelian" value="Tanggal pembelian" />
                        <input id="tanggal_pembelian" type="date" value={data.tanggal_pembelian} onChange={(event) => setData('tanggal_pembelian', event.target.value)} required className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                        <InputError message={errors.tanggal_pembelian} className="mt-1" />
                    </div>
                    <div className="sm:col-span-2">
                        <InputLabel htmlFor="keterangan" value="Keterangan (opsional)" />
                        <textarea id="keterangan" value={data.keterangan} onChange={(event) => setData('keterangan', event.target.value)} rows={2} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                        <InputError message={errors.keterangan} className="mt-1" />
                    </div>
                </section>

                <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div><h2 className="text-lg font-semibold text-slate-900">Barang yang dibeli</h2><p className="text-sm text-slate-500">Pilih produk katalog atau masukkan barang khusus.</p></div>
                        <button type="button" onClick={tambahBarang} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Tambah barang</button>
                    </div>
                    <InputError message={errors.items} />
                    {data.items.map((barang, index) => (
                        <div key={index} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="flex items-center justify-between">
                                <h3 className="font-semibold text-slate-800">Barang {index + 1}</h3>
                                {data.items.length > 1 && <button type="button" onClick={() => hapusBarang(index)} className="text-sm font-medium text-red-600 hover:text-red-800">Hapus</button>}
                            </div>
                            <div>
                                <InputLabel htmlFor={`jenis-${index}`} value="Jenis barang" />
                                <select id={`jenis-${index}`} value={barang.jenis_barang} onChange={(event) => {
                                    const jenis = event.target.value as BarangPembelian['jenis_barang'];
                                    const items = [...data.items];
                                    items[index] = { ...items[index], jenis_barang: jenis, produk_id: '', nama_barang: '', spesifikasi_barang: '' };
                                    setData('items', items);
                                }} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                                    <option value="katalog">Produk katalog</option>
                                    <option value="khusus">Barang khusus</option>
                                </select>
                                <InputError message={errorItem(index, 'jenis_barang')} className="mt-1" />
                            </div>
                            {barang.jenis_barang === 'katalog' ? (
                                <div>
                                    <InputLabel htmlFor={`produk-${index}`} value="Produk" />
                                    <select id={`produk-${index}`} value={barang.produk_id} onChange={(event) => ubahBarang(index, 'produk_id', event.target.value)} required className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                                        <option value="">Pilih produk katalog</option>
                                        {produk.map((item) => <option key={item.id} value={item.id}>{item.name}{[item.brand, item.model].filter(Boolean).length ? ` · ${[item.brand, item.model].filter(Boolean).join(' ')}` : ''}</option>)}
                                    </select>
                                    {produk.length === 0 && <p className="mt-1 text-xs text-amber-700">Belum ada produk katalog aktif. Barang khusus tetap dapat dicatat.</p>}
                                    <InputError message={errorItem(index, 'produk_id')} className="mt-1" />
                                </div>
                            ) : (
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <InputLabel htmlFor={`nama-${index}`} value="Nama barang" />
                                        <input id={`nama-${index}`} value={barang.nama_barang} onChange={(event) => ubahBarang(index, 'nama_barang', event.target.value)} required maxLength={200} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                                        <InputError message={errorItem(index, 'nama_barang')} className="mt-1" />
                                    </div>
                                    <div>
                                        <InputLabel htmlFor={`spesifikasi-${index}`} value="Spesifikasi (opsional)" />
                                        <input id={`spesifikasi-${index}`} value={barang.spesifikasi_barang} onChange={(event) => ubahBarang(index, 'spesifikasi_barang', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                                        <InputError message={errorItem(index, 'spesifikasi_barang')} className="mt-1" />
                                    </div>
                                </div>
                            )}
                            <div className="grid gap-4 sm:grid-cols-3">
                                <div>
                                    <InputLabel htmlFor={`jumlah-${index}`} value="Jumlah" />
                                    <input id={`jumlah-${index}`} type="number" min="1" step="1" value={barang.jumlah} onChange={(event) => ubahBarang(index, 'jumlah', event.target.value)} required className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                                    <InputError message={errorItem(index, 'jumlah')} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor={`harga-${index}`} value="Harga beli satuan (Rp)" />
                                    <input id={`harga-${index}`} type="number" min="0.01" step="0.01" value={barang.harga_beli} onChange={(event) => ubahBarang(index, 'harga_beli', event.target.value)} required className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                                    <InputError message={errorItem(index, 'harga_beli')} className="mt-1" />
                                </div>
                                <div className="flex flex-col justify-center rounded-lg bg-slate-50 px-4 py-2">
                                    <span className="text-xs font-medium text-slate-500">Subtotal</span>
                                    <span className="mt-1 font-semibold text-slate-900">{rupiah(subtotal(barang))}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-900 px-5 py-4 text-white">
                        <span className="font-medium">Total pembelian</span>
                        <span className="text-xl font-bold">{rupiah(total)}</span>
                    </div>
                </section>

                <div className="flex justify-end gap-3">
                    <Link href={route('admin.pembelian.index')} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700">Batal</Link>
                    <button type="submit" disabled={processing || pemasok.length === 0} className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{processing ? 'Menyimpan…' : pembelian ? 'Simpan perubahan' : 'Simpan pembelian'}</button>
                </div>
                </fieldset>
            </form>
        </AdminLayout>
    );
}
