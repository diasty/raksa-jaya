import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import Pagination from '@/Components/Admin/Pagination';
import { PageProps } from '@/types';
import { Link, router } from '@inertiajs/react';
import { ArrowRight, Search } from 'lucide-react';
import { useEffect, useState } from 'react';

type PenjualanRingkas = {
    id: number;
    nomor_penjualan: string;
    tanggal_penjualan: string;
    total_penjualan: string;
    total_hpp: string;
    ppn: string;
    pph_final: string;
    keuntungan: string;
    detail_penjualan_count: number;
};

type Props = PageProps<{
    penjualan: {
        data: PenjualanRingkas[];
        links: { url: string | null; label: string; active: boolean }[];
        total: number;
        current_page: number;
        last_page: number;
    };
    filter: { cari: string };
}>;

const formatRupiah = (nilai: string | number) => new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(nilai) || 0);

function formatTanggal(nilai: string): string {
    const tanggal = new Date(`${nilai.slice(0, 10)}T00:00:00`);
    return Number.isNaN(tanggal.getTime()) ? nilai : new Intl.DateTimeFormat('id-ID', {
        day: '2-digit', month: 'long', year: 'numeric',
    }).format(tanggal);
}

export default function Index({ auth, flash, penjualan, filter }: Props) {
    const [cari, setCari] = useState(filter.cari);

    useEffect(() => setCari(filter.cari), [filter.cari]);

    useEffect(() => {
        const kataKunci = cari.trim();
        if (kataKunci === filter.cari) return undefined;

        const jeda = window.setTimeout(() => {
            router.get(route('admin.penjualan.index'), kataKunci ? { cari: kataKunci } : {}, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        }, 350);

        return () => window.clearTimeout(jeda);
    }, [cari, filter.cari]);

    return (
        <AdminLayout user={auth.user} title="Penjualan">
            <FlashMessage flash={flash} />
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-sm font-semibold text-blue-700">Operasional</p>
                    <h1 className="mt-1 text-2xl font-bold text-slate-900">Penjualan</h1>
                    <p className="mt-1 text-sm text-slate-500">Daftar transaksi penjualan dari persediaan.</p>
                </div>
                <Link href={route('admin.penjualan.create')} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800">
                    Tambah penjualan
                </Link>
            </div>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold text-slate-900">Riwayat transaksi</h2>
                        <p className="mt-1 text-xs text-slate-500">{penjualan.total.toLocaleString('id-ID')} transaksi{filter.cari ? ` cocok dengan “${filter.cari}”` : ''} · halaman {penjualan.current_page} dari {penjualan.last_page}.</p>
                    </div>
                    <label className="relative block w-full sm:max-w-xs">
                        <span className="sr-only">Cari nomor atau keterangan penjualan</span>
                        <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input value={cari} onChange={(event) => setCari(event.target.value)} placeholder="Cari nomor atau keterangan…" className="w-full rounded-lg border-slate-300 pl-9 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                    </label>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1050px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3">Nomor / tanggal</th>
                                <th className="px-5 py-3 text-right">Penjualan</th>
                                <th className="px-5 py-3 text-right">HPP</th>
                                <th className="px-5 py-3 text-right">PPN</th>
                                <th className="px-5 py-3 text-right">PPh Final</th>
                                <th className="px-5 py-3 text-right">Keuntungan</th>
                                <th className="px-5 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {penjualan.data.map((item) => (
                                <tr key={item.id} className="transition hover:bg-slate-50/70">
                                    <td className="px-5 py-4">
                                        <p className="font-semibold text-slate-900">{item.nomor_penjualan}</p>
                                        <p className="mt-1 text-xs text-slate-500">{formatTanggal(item.tanggal_penjualan)}</p>
                                    </td>
                                    <td className="px-5 py-4 text-right font-medium text-slate-800">{formatRupiah(item.total_penjualan)}</td>
                                    <td className="px-5 py-4 text-right text-slate-600">{formatRupiah(item.total_hpp)}</td>
                                    <td className="px-5 py-4 text-right text-slate-600">{formatRupiah(item.ppn)}</td>
                                    <td className="px-5 py-4 text-right text-slate-600">{formatRupiah(item.pph_final)}</td>
                                    <td className="px-5 py-4 text-right font-semibold text-emerald-700">{formatRupiah(item.keuntungan)}</td>
                                    <td className="px-5 py-4 text-right">
                                        <Link href={route('admin.penjualan.show', item.id)} className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-900">
                                            Detail <ArrowRight size={15} />
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                            {penjualan.data.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="px-5 py-14 text-center">
                                        <p className="font-medium text-slate-700">{filter.cari ? 'Transaksi tidak ditemukan.' : 'Belum ada transaksi penjualan.'}</p>
                                        <p className="mt-1 text-sm text-slate-500">{filter.cari ? 'Coba kata kunci lain atau kosongkan pencarian.' : 'Transaksi yang berhasil disimpan akan muncul di sini.'}</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4">
                    <p className="text-xs text-slate-500">Pencarian mencakup nomor penjualan dan keterangan.</p>
                    <Pagination links={penjualan.links} />
                </div>
            </section>
        </AdminLayout>
    );
}
