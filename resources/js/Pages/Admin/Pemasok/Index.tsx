import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import Pagination from '@/Components/Admin/Pagination';
import { PageProps } from '@/types';
import { Link, router } from '@inertiajs/react';

type Pemasok = {
    id: number;
    nama_pemasok: string;
    alamat: string | null;
    nomor_telepon: string | null;
    email: string | null;
    pembelian_count: number;
};

type IndexProps = Omit<PageProps<{
    pemasok: {
        data: Pemasok[];
        links: { url: string | null; label: string; active: boolean }[];
        total: number;
    };
}>, 'flash'> & {
    flash?: { success?: string; error?: string };
};

export default function Index({ auth, flash, pemasok }: IndexProps) {
    const hapusPemasok = (item: Pemasok) => {
        if (item.pembelian_count > 0) {
            window.alert('Pemasok tidak dapat dihapus karena sudah memiliki transaksi pembelian.');
            return;
        }

        if (window.confirm(`Hapus pemasok "${item.nama_pemasok}"?`)) {
            router.delete(route('admin.pemasok.destroy', item.id));
        }
    };

    return (
        <AdminLayout user={auth.user} title="Pemasok">
            <FlashMessage flash={flash} />
            {flash?.error && (
                <div role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {flash.error}
                </div>
            )}
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Pemasok</h1>
                    <p className="mt-1 text-sm text-slate-500">Kelola data pemasok untuk transaksi pembelian.</p>
                </div>
                <Link href={route('admin.pemasok.create')} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                    Tambah pemasok
                </Link>
            </div>
            <p className="mb-3 text-sm text-slate-500">{pemasok.total} pemasok</p>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3">Nama pemasok</th>
                                <th className="px-5 py-3">Kontak</th>
                                <th className="px-5 py-3">Alamat</th>
                                <th className="px-5 py-3">Pembelian</th>
                                <th className="px-5 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {pemasok.data.map((item) => (
                                <tr key={item.id}>
                                    <td className="px-5 py-4 font-semibold text-slate-800">{item.nama_pemasok}</td>
                                    <td className="px-5 py-4 text-slate-600">
                                        {item.nomor_telepon && <p>{item.nomor_telepon}</p>}
                                        {item.email && <p className="mt-1">{item.email}</p>}
                                        {!item.nomor_telepon && !item.email && '—'}
                                    </td>
                                    <td className="max-w-xs whitespace-pre-line px-5 py-4 text-slate-600">{item.alamat || '—'}</td>
                                    <td className="px-5 py-4 text-slate-600">{item.pembelian_count}</td>
                                    <td className="px-5 py-4 text-right">
                                        <div className="inline-flex gap-3">
                                            <Link href={route('admin.pemasok.edit', item.id)} className="font-medium text-blue-700 hover:text-blue-900">Ubah</Link>
                                            <button type="button" onClick={() => hapusPemasok(item)} className="font-medium text-red-600 hover:text-red-800">Hapus</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {pemasok.data.length === 0 && (
                                <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">Belum ada data pemasok.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="border-t border-slate-100 p-4"><Pagination links={pemasok.links} /></div>
            </div>
        </AdminLayout>
    );
}
