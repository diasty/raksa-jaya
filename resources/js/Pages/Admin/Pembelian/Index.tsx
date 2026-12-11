import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import Pagination from '@/Components/Admin/Pagination';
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
    sumber_penjualan_count: number;
    produk: { name: string } | null;
};

type Pembelian = {
    id: number;
    nomor_pembelian: string;
    tanggal_pembelian: string;
    total_pembelian: string;
    pemasok: { nama_pemasok: string };
    pengguna: { name: string } | null;
    detail_pembelian: DetailPembelian[];
};

type IndexProps = Omit<PageProps<{
    pembelian: {
        data: Pembelian[];
        links: { url: string | null; label: string; active: boolean }[];
        total: number;
    };
}>, 'flash'> & { flash?: { success?: string; error?: string } };

const rupiah = (nilai: string | number) => new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
}).format(Number(nilai));

export default function Index({ auth, flash, pembelian }: IndexProps) {
    const hapusPembelian = (transaksi: Pembelian) => {
        if (transaksi.detail_pembelian.some((detail) => detail.sumber_penjualan_count > 0)) {
            window.alert('Pembelian tidak dapat dihapus karena stoknya sudah digunakan dalam penjualan.');
            return;
        }

        if (window.confirm(`Hapus transaksi pembelian ${transaksi.nomor_pembelian}?`)) {
            router.delete(route('admin.pembelian.destroy', transaksi.id));
        }
    };

    return (
        <AdminLayout user={auth.user} title="Pembelian">
            <FlashMessage flash={flash} />
            {flash?.error && <div role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{flash.error}</div>}
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Pembelian</h1>
                    <p className="mt-1 text-sm text-slate-500">Riwayat barang yang dibeli dari pemasok.</p>
                </div>
                <Link href={route('admin.pembelian.create')} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                    Tambah pembelian
                </Link>
            </div>
            <p className="mb-3 text-sm text-slate-500">{pembelian.total} transaksi pembelian</p>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[780px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3">Nomor / tanggal</th>
                                <th className="px-5 py-3">Pemasok</th>
                                <th className="px-5 py-3">Barang</th>
                                <th className="px-5 py-3 text-right">Total</th>
                                <th className="px-5 py-3">Pengguna</th>
                                <th className="px-5 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {pembelian.data.map((transaksi) => (
                                <tr key={transaksi.id}>
                                    <td className="px-5 py-4">
                                        <p className="font-semibold text-slate-800">{transaksi.nomor_pembelian}</p>
                                        <p className="mt-1 text-xs text-slate-500">{transaksi.tanggal_pembelian}</p>
                                    </td>
                                    <td className="px-5 py-4">{transaksi.pemasok?.nama_pemasok ?? '—'}</td>
                                    <td className="px-5 py-4">
                                        <ul className="space-y-1 text-slate-600">
                                            {transaksi.detail_pembelian.map((detail) => (
                                                <li key={detail.id}>
                                                    <Link href={route('admin.pembelian.show', transaksi.id)} className="font-medium text-blue-700 hover:text-blue-900">
                                                        {detail.jenis_barang === 'katalog' ? detail.produk?.name : detail.nama_barang}
                                                    </Link>
                                                    {' '}<span className="text-slate-400">× {detail.jumlah}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </td>
                                    <td className="px-5 py-4 text-right font-semibold">{rupiah(transaksi.total_pembelian)}</td>
                                    <td className="px-5 py-4 text-slate-600">{transaksi.pengguna?.name ?? '—'}</td>
                                    <td className="px-5 py-4 text-right">
                                        <div className="inline-flex gap-3">
                                            <Link href={route('admin.pembelian.show', transaksi.id)} className="font-medium text-blue-700 hover:text-blue-900">Detail</Link>
                                            <Link href={route('admin.pembelian.edit', transaksi.id)} className="font-medium text-blue-700 hover:text-blue-900">Edit</Link>
                                            <button type="button" onClick={() => hapusPembelian(transaksi)} className="font-medium text-red-600 hover:text-red-800">Hapus</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {pembelian.data.length === 0 && (
                                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">Belum ada transaksi pembelian.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="border-t border-slate-100 p-4"><Pagination links={pembelian.links} /></div>
            </div>
        </AdminLayout>
    );
}
