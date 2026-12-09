import AdminLayout from '@/Components/Admin/AdminLayout';
import Pagination from '@/Components/Admin/Pagination';
import { PageProps } from '@/types';
import { router } from '@inertiajs/react';
import { ArrowDownLeft, ArrowUpRight, Banknote, Info } from 'lucide-react';
import { FormEvent, useState } from 'react';

type PenjualanKas = { id: number; nomor_penjualan: string; tanggal_penjualan: string; total_penjualan: string; ppn: string };
type PembelianKas = { id: number; nomor_pembelian: string; tanggal_pembelian: string; total_pembelian: string; pemasok: { nama_pemasok: string } | null };
type Paginator<T> = { data: T[]; links: { url: string | null; label: string; active: boolean }[]; current_page: number; last_page: number };
type Props = PageProps<{
    ringkasan: { kas_masuk: string; kas_keluar: string; arus_kas_bersih: string; kewajiban_pph_final: string; jumlah_penjualan: number; jumlah_pembelian: number };
    transaksiPenjualan: Paginator<PenjualanKas>;
    transaksiPembelian: Paginator<PembelianKas>;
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

export default function ArusKas({ auth, ringkasan, transaksiPenjualan, transaksiPembelian, filter }: Props) {
    const [periode, setPeriode] = useState(filter);
    const terapkanFilter = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(route('admin.laporan.arus-kas'), periode, { preserveState: true, preserveScroll: true, replace: true });
    };

    return (
        <AdminLayout user={auth.user} title="Laporan Arus Kas">
            <div className="mb-6">
                <p className="text-sm font-semibold text-blue-700">Laporan operasional</p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">Arus Kas</h1>
                <p className="mt-1 text-sm text-slate-500">Penerimaan penjualan dan pembayaran pembelian berdasarkan tanggal transaksi.</p>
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

            <p className="mb-4 text-xs text-slate-500">Ringkasan mencakup seluruh transaksi dalam periode terpilih. Rincian penjualan dan pembelian ditampilkan masing-masing per 20 transaksi.</p>

            <section className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Kartu label="Kas masuk · penjualan" nilai={ringkasan.kas_masuk} icon={<ArrowDownLeft size={18} />} />
                <Kartu label="Kas keluar · pembelian" nilai={ringkasan.kas_keluar} icon={<ArrowUpRight size={18} />} />
                <Kartu label="Arus kas bersih" nilai={ringkasan.arus_kas_bersih} icon={<Banknote size={18} />} utama />
                <Kartu label="PPh Final · kewajiban" nilai={ringkasan.kewajiban_pph_final} icon={<Info size={18} />} />
            </section>

            <div className="mb-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <Info size={18} className="mt-0.5 shrink-0" />
                <p>PPh Final ditampilkan sebagai informasi kewajiban pajak dan tidak dikurangkan dari arus kas karena tanggal pembayarannya belum dicatat. Kas masuk penjualan mencakup PPN; PPN bukan pendapatan.</p>
            </div>

            <div className="space-y-6">
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                        <h2 className="font-semibold text-slate-900">Kas masuk dari penjualan</h2>
                        <p className="mt-1 text-sm text-slate-500">{ringkasan.jumlah_penjualan.toLocaleString('id-ID')} transaksi · nilai diterima termasuk PPN.</p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[700px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Nomor / tanggal</th><th className="px-5 py-3 text-right">PPN dalam penerimaan</th><th className="px-5 py-3 text-right">Kas masuk</th></tr></thead>
                            <tbody className="divide-y divide-slate-100">
                                {transaksiPenjualan.data.map((baris) => <tr key={baris.id}><td className="px-5 py-4"><p className="font-semibold text-slate-800">{baris.nomor_penjualan}</p><p className="mt-1 text-xs text-slate-500">{tanggalIndonesia(baris.tanggal_penjualan)}</p></td><td className="px-5 py-4 text-right text-slate-600">{rupiah(baris.ppn)}</td><td className="px-5 py-4 text-right font-semibold text-emerald-700">{rupiah(baris.total_penjualan)}</td></tr>)}
                                {transaksiPenjualan.data.length === 0 && <tr><td colSpan={3} className="px-5 py-10 text-center text-slate-500">Tidak ada penerimaan penjualan pada periode ini.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                    <div className="border-t border-slate-100 p-4"><Pagination links={transaksiPenjualan.links} /></div>
                </section>

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                        <h2 className="font-semibold text-slate-900">Kas keluar untuk pembelian</h2>
                        <p className="mt-1 text-sm text-slate-500">{ringkasan.jumlah_pembelian.toLocaleString('id-ID')} transaksi · dianggap dibayar pada tanggal pembelian.</p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[700px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Nomor / tanggal</th><th className="px-5 py-3">Pemasok</th><th className="px-5 py-3 text-right">Kas keluar</th></tr></thead>
                            <tbody className="divide-y divide-slate-100">
                                {transaksiPembelian.data.map((baris) => <tr key={baris.id}><td className="px-5 py-4"><p className="font-semibold text-slate-800">{baris.nomor_pembelian}</p><p className="mt-1 text-xs text-slate-500">{tanggalIndonesia(baris.tanggal_pembelian)}</p></td><td className="px-5 py-4 text-slate-600">{baris.pemasok?.nama_pemasok ?? '—'}</td><td className="px-5 py-4 text-right font-semibold text-rose-700">{rupiah(baris.total_pembelian)}</td></tr>)}
                                {transaksiPembelian.data.length === 0 && <tr><td colSpan={3} className="px-5 py-10 text-center text-slate-500">Tidak ada pembayaran pembelian pada periode ini.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                    <div className="border-t border-slate-100 p-4"><Pagination links={transaksiPembelian.links} /></div>
                </section>
            </div>
        </AdminLayout>
    );
}

function Kartu({ label, nilai, icon, utama = false }: { label: string; nilai: string; icon: React.ReactNode; utama?: boolean }) {
    return <div className={`rounded-xl border p-5 shadow-sm ${utama ? 'border-slate-800 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-900'}`}><div className="flex items-center justify-between"><p className={`text-sm font-medium ${utama ? 'text-slate-300' : 'text-slate-500'}`}>{label}</p><span className={utama ? 'text-blue-200' : 'text-blue-700'}>{icon}</span></div><p className="mt-3 text-xl font-bold">{rupiah(nilai)}</p></div>;
}
