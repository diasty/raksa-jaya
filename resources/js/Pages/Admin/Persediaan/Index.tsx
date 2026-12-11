import AdminLayout from '@/Components/Admin/AdminLayout';
import Pagination from '@/Components/Admin/Pagination';
import { PageProps } from '@/types';
import { Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

type Spesifikasi = { label: string; value: string }[] | string | null;

type BarangStok = {
    jenis_barang: 'katalog' | 'khusus';
    produk_id: number | null;
    nama_barang: string | null;
    spesifikasi_barang: string | null;
    total_stok: number;
    produk: { id: number; name: string; specifications: { label: string; value: string }[] | null } | null;
};

type IndexProps = PageProps<{
    stok: {
        data: BarangStok[];
        links: { url: string | null; label: string; active: boolean }[];
        total: number;
        current_page: number;
    };
    ringkasan: { jumlah_jenis_barang: number; total_unit: number };
    filter: { cari: string };
}>;

function tampilkanSpesifikasi(barang: BarangStok): string {
    if (barang.jenis_barang === 'khusus') return barang.spesifikasi_barang || '—';

    const spesifikasi: Spesifikasi = barang.produk?.specifications ?? null;
    if (Array.isArray(spesifikasi)) {
        return spesifikasi.map((item) => `${item.label}: ${item.value}`).join(' · ') || '—';
    }

    return spesifikasi || '—';
}

export default function Index({ auth, stok, ringkasan, filter }: IndexProps) {
    const [cari, setCari] = useState(filter.cari);

    const cariBarang = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(route('admin.persediaan.index'), cari.trim() ? { cari: cari.trim() } : {}, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const resetPencarian = () => {
        setCari('');
        router.get(route('admin.persediaan.index'), {}, { preserveState: true, replace: true });
    };

    return (
        <AdminLayout user={auth.user} title="Persediaan">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-900">Persediaan</h1>
                <p className="mt-1 text-sm text-slate-500">Stok tersedia dihitung dari sisa setiap detail pembelian.</p>
            </div>

            <div className="mb-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm font-medium text-slate-500">Jenis barang tersedia</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{ringkasan.jumlah_jenis_barang}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm font-medium text-slate-500">Total unit stok tersedia</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{ringkasan.total_unit.toLocaleString('id-ID')}</p>
                </div>
            </div>

            <form onSubmit={cariBarang} className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="min-w-[240px] flex-1">
                    <label htmlFor="cari-persediaan" className="mb-1 block text-sm font-medium text-slate-700">Cari barang</label>
                    <input id="cari-persediaan" type="search" value={cari} onChange={(event) => setCari(event.target.value)} placeholder="Nama barang atau spesifikasi" className="block w-full rounded-lg border-slate-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                </div>
                <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Cari</button>
                <button type="button" onClick={resetPencarian} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Reset</button>
            </form>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3">No.</th>
                                <th className="px-5 py-3">Nama barang</th>
                                <th className="px-5 py-3">Jenis barang</th>
                                <th className="px-5 py-3">Spesifikasi</th>
                                <th className="px-5 py-3 text-right">Total stok tersedia</th>
                                <th className="px-5 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {stok.data.map((barang, index) => {
                                const identitas = barang.jenis_barang === 'katalog'
                                    ? { jenis_barang: 'katalog', produk_id: barang.produk_id }
                                    : { jenis_barang: 'khusus', nama_barang: barang.nama_barang, spesifikasi_barang: barang.spesifikasi_barang };
                                const nama = barang.jenis_barang === 'katalog' ? barang.produk?.name ?? 'Produk tidak ditemukan' : barang.nama_barang;

                                return (
                                    <tr key={`${barang.jenis_barang}-${barang.produk_id ?? `${barang.nama_barang}-${barang.spesifikasi_barang}`}`}>
                                        <td className="px-5 py-4 text-slate-500">{(stok.current_page - 1) * 15 + index + 1}</td>
                                        <td className="px-5 py-4 font-semibold text-slate-800">{nama}</td>
                                        <td className="px-5 py-4">{barang.jenis_barang === 'katalog' ? 'Katalog' : 'Khusus'}</td>
                                        <td className="max-w-sm px-5 py-4 text-slate-600">{tampilkanSpesifikasi(barang)}</td>
                                        <td className="px-5 py-4 text-right font-semibold">{Number(barang.total_stok).toLocaleString('id-ID')}</td>
                                        <td className="px-5 py-4 text-right">
                                            <Link href={route('admin.persediaan.detail', identitas)} className="font-medium text-blue-700 hover:text-blue-900">Detail</Link>
                                        </td>
                                    </tr>
                                );
                            })}
                            {stok.data.length === 0 && (
                                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">Belum ada stok tersedia yang cocok dengan pencarian.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="border-t border-slate-100 p-4"><Pagination links={stok.links} /></div>
            </div>
        </AdminLayout>
    );
}
