import AdminLayout from '@/Components/Admin/AdminLayout';
import Pagination from '@/Components/Admin/Pagination';
import { PageProps } from '@/types';
import { router } from '@inertiajs/react';
import { Calculator, Coins, ReceiptText, TrendingUp } from 'lucide-react';
import { FormEvent, useState } from 'react';

type BarisLabaRugi = {
    id: number;
    nomor_penjualan: string;
    tanggal_penjualan: string;
    dpp: string;
    total_hpp: string;
    pph_final: string;
    laba_setelah_pph: string;
};
type Props = PageProps<{
    ringkasan: { pendapatan: string; hpp: string; pph_final: string; laba_bersih: string; jumlah_transaksi: number };
    transaksi: {
        data: BarisLabaRugi[];
        links: { url: string | null; label: string; active: boolean }[];
        current_page: number;
        last_page: number;
    };
    filter: { mulai: string; akhir: string };
}>;

const rupiah = (nilai: string | number) => new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(nilai) || 0);

function tanggalIndonesia(nilai: string): string {
    const tanggal = new Date(`${nilai.slice(0, 10)}T00:00:00`);
    return Number.isNaN(tanggal.getTime()) ? nilai : new Intl.DateTimeFormat('id-ID', {
        day: '2-digit', month: 'long', year: 'numeric',
    }).format(tanggal);
}

export default function LabaRugi({ auth, ringkasan, transaksi, filter }: Props) {
    const [periode, setPeriode] = useState(filter);
    const terapkanFilter = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(route('admin.laporan.laba-rugi'), periode, { preserveState: true, preserveScroll: true, replace: true });
    };

    return (
        <AdminLayout user={auth.user} title="Laporan Laba Rugi">
            <div className="mb-6">
                <p className="text-sm font-semibold text-blue-700">Laporan operasional</p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">Laba Rugi</h1>
                <p className="mt-1 text-sm text-slate-500">Pendapatan dihitung dari DPP, dengan HPP aktual dan PPh Final.</p>
            </div>

            <form onSubmit={terapkanFilter} className="mb-5 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <div>
                    <label htmlFor="mulai" className="block text-sm font-medium text-slate-700">Tanggal mulai</label>
                    <input id="mulai" type="date" required value={periode.mulai} onChange={(event) => setPeriode({ ...periode, mulai: event.target.value })} className="mt-1 block w-full rounded-lg border-slate-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                </div>
                <div>
                    <label htmlFor="akhir" className="block text-sm font-medium text-slate-700">Tanggal akhir</label>
                    <input id="akhir" type="date" required min={periode.mulai} value={periode.akhir} onChange={(event) => setPeriode({ ...periode, akhir: event.target.value })} className="mt-1 block w-full rounded-lg border-slate-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                </div>
                <button type="submit" className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800">Terapkan periode</button>
            </form>

            <p className="mb-4 text-xs text-slate-500">Ringkasan mencakup seluruh {ringkasan.jumlah_transaksi.toLocaleString('id-ID')} transaksi dalam periode. Rincian ditampilkan per 20 transaksi.</p>

            <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Kartu label="Pendapatan (DPP)" nilai={ringkasan.pendapatan} icon={<Coins size={18} />} />
                <Kartu label="Total HPP" nilai={ringkasan.hpp} icon={<Calculator size={18} />} />
                <Kartu label="PPh Final" nilai={ringkasan.pph_final} icon={<ReceiptText size={18} />} />
                <Kartu label="Laba bersih setelah PPh" nilai={ringkasan.laba_bersih} icon={<TrendingUp size={18} />} utama />
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                    <h2 className="font-semibold text-slate-900">Rincian transaksi penjualan</h2>
                    <p className="mt-1 text-sm text-slate-500">Laba bersih per transaksi = DPP − HPP − PPh Final.</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3">Nomor / tanggal</th>
                                <th className="px-5 py-3 text-right">Pendapatan (DPP)</th>
                                <th className="px-5 py-3 text-right">HPP</th>
                                <th className="px-5 py-3 text-right">PPh Final</th>
                                <th className="px-5 py-3 text-right">Laba bersih</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {transaksi.data.map((baris) => (
                                <tr key={baris.id}>
                                    <td className="px-5 py-4"><p className="font-semibold text-slate-800">{baris.nomor_penjualan}</p><p className="mt-1 text-xs text-slate-500">{tanggalIndonesia(baris.tanggal_penjualan)}</p></td>
                                    <td className="px-5 py-4 text-right">{rupiah(baris.dpp)}</td>
                                    <td className="px-5 py-4 text-right">{rupiah(baris.total_hpp)}</td>
                                    <td className="px-5 py-4 text-right">{rupiah(baris.pph_final)}</td>
                                    <td className="px-5 py-4 text-right font-semibold text-emerald-700">{rupiah(baris.laba_setelah_pph)}</td>
                                </tr>
                            ))}
                            {transaksi.data.length === 0 && <tr><td colSpan={5} className="px-5 py-14 text-center"><p className="font-medium text-slate-700">Belum ada transaksi pada periode ini.</p><p className="mt-1 text-sm text-slate-500">Ubah periode tanggal untuk melihat transaksi lainnya.</p></td></tr>}
                        </tbody>
                    </table>
                </div>
                <div className="border-t border-slate-100 p-4"><Pagination links={transaksi.links} /></div>
            </section>
        </AdminLayout>
    );
}

function Kartu({ label, nilai, icon, utama = false }: { label: string; nilai: string; icon: React.ReactNode; utama?: boolean }) {
    return <div className={`rounded-xl border p-5 shadow-sm ${utama ? 'border-slate-800 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-900'}`}><div className="flex items-center justify-between"><p className={`text-sm font-medium ${utama ? 'text-slate-300' : 'text-slate-500'}`}>{label}</p><span className={utama ? 'text-blue-200' : 'text-blue-700'}>{icon}</span></div><p className="mt-3 text-xl font-bold">{rupiah(nilai)}</p></div>;
}
