import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import { PageProps } from '@/types';
import { Link, router } from '@inertiajs/react';

type DetailPembelian = {
    id: number;
    jenis_barang: 'katalog' | 'khusus';
    nama_barang: string | null;
    spesifikasi_barang: string | null;
    jumlah: number;
    harga_beli: string;
    subtotal: string;
    sisa_stok: number;
    sumber_penjualan_count: number;
    produk: { name: string } | null;
};

type ShowProps = Omit<PageProps<{
    pembelian: {
        id: number;
        nomor_pembelian: string;
        tanggal_pembelian: string;
        total_pembelian: string;
        keterangan: string | null;
        pemasok: { nama_pemasok: string };
        pengguna: { name: string } | null;
        detail_pembelian: DetailPembelian[];
    };
    sudahDigunakan: boolean;
}>, 'flash'> & { flash?: { success?: string; error?: string } };

const rupiah = (nilai: string | number) => new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(nilai));

export default function Show({ auth, flash, pembelian, sudahDigunakan }: ShowProps) {
    const hapusPembelian = () => {
        if (sudahDigunakan) {
            window.alert('Pembelian tidak dapat dihapus karena stoknya sudah digunakan dalam penjualan.');
            return;
        }

        if (window.confirm(`Hapus transaksi pembelian ${pembelian.nomor_pembelian}?`)) {
            router.delete(route('admin.pembelian.destroy', pembelian.id));
        }
    };

    return (
        <AdminLayout user={auth.user} title={`Detail ${pembelian.nomor_pembelian}`}>
            <FlashMessage flash={flash} />
            {flash?.error && <div role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{flash.error}</div>}
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <Link href={route('admin.pembelian.index')} className="text-sm font-medium text-blue-700">← Kembali ke pembelian</Link>
                    <h1 className="mt-3 text-2xl font-bold text-slate-900">{pembelian.nomor_pembelian}</h1>
                    <p className="mt-1 text-sm text-slate-500">Detail transaksi pembelian</p>
                </div>
                <div className="flex gap-3">
                    <Link href={route('admin.pembelian.edit', pembelian.id)} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700">Edit</Link>
                    <button type="button" onClick={hapusPembelian} className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700">Hapus</button>
                </div>
            </div>
            {sudahDigunakan && (
                <div role="status" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    Sebagian stok transaksi ini sudah dialokasikan ke penjualan. Edit dan hapus dibatasi agar riwayat stok dan HPP tetap terjaga.
                </div>
            )}
            <section className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
                <div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Tanggal</p><p className="mt-1 font-semibold text-slate-800">{pembelian.tanggal_pembelian.split('T')[0]}</p></div>
                <div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Pemasok</p><p className="mt-1 font-semibold text-slate-800">{pembelian.pemasok?.nama_pemasok ?? '—'}</p></div>
                <div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Pengguna</p><p className="mt-1 font-semibold text-slate-800">{pembelian.pengguna?.name ?? '—'}</p></div>
                <div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total pembelian</p><p className="mt-1 font-semibold text-slate-800">{rupiah(pembelian.total_pembelian)}</p></div>
                {pembelian.keterangan && <div className="sm:col-span-2 lg:col-span-4"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Keterangan</p><p className="mt-1 whitespace-pre-line text-slate-700">{pembelian.keterangan}</p></div>}
            </section>
            <section>
                <h2 className="mb-3 text-lg font-semibold text-slate-900">Barang dalam transaksi</h2>
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="px-5 py-3">Jenis</th><th className="px-5 py-3">Nama barang</th><th className="px-5 py-3">Spesifikasi</th>
                                    <th className="px-5 py-3 text-right">Jumlah</th><th className="px-5 py-3 text-right">Harga beli</th><th className="px-5 py-3 text-right">Subtotal</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {pembelian.detail_pembelian.map((detail) => (
                                    <tr key={detail.id}>
                                        <td className="px-5 py-4">{detail.jenis_barang === 'katalog' ? 'Katalog' : 'Khusus'}</td>
                                        <td className="px-5 py-4 font-medium text-slate-800">{detail.jenis_barang === 'katalog' ? detail.produk?.name ?? 'Produk tidak ditemukan' : detail.nama_barang}</td>
                                        <td className="px-5 py-4 text-slate-600">{detail.jenis_barang === 'khusus' ? detail.spesifikasi_barang || '—' : '—'}</td>
                                        <td className="px-5 py-4 text-right">{detail.jumlah}</td>
                                        <td className="px-5 py-4 text-right">{rupiah(detail.harga_beli)}</td>
                                        <td className="px-5 py-4 text-right font-semibold">{rupiah(detail.subtotal)}</td>
                                    </tr>
                                ))}
                                {pembelian.detail_pembelian.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">Tidak ada detail barang pada transaksi ini.</td></tr>}
                            </tbody>
                            <tfoot className="border-t border-slate-200 bg-slate-50"><tr><th colSpan={5} className="px-5 py-4 text-right">Total</th><th className="px-5 py-4 text-right">{rupiah(pembelian.total_pembelian)}</th></tr></tfoot>
                        </table>
                    </div>
                </div>
            </section>
        </AdminLayout>
    );
}
