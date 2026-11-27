import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import { PageProps } from '@/types';
import { Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

type Report = {
    period: { from: string; to: string };
    net_sales: number;
    gross_sales: number;
    returns_and_discounts: number;
    cogs: number;
    gross_profit: number;
    operating_expenses: number;
    operating_profit: number;
    pre_tax_profit_estimate: number;
    verified_incoming_payments: number;
    outgoing_cash: number;
    receivable: number;
    estimated_tax: number;
    verified_tax: number;
    reconciled_tax: number;
    pending_tax_unreconciled: number;
    gross_margin_percent: number | null;
    temporary: boolean;
    temporary_reasons: string[];
    tax_config: { is_pkp: boolean; pph_regime: string; status: string; effective_from: string } | null;
    sales_by_channel: Array<{ channel: string; transactions: number; gross_sales: number; credits: number; net_sales: number; cogs: number; gross_profit: number }>;
    sales_by_period: Array<{ period: string; net_sales: number; cogs: number; gross_profit: number }>;
    receivable_aging: Array<{ bucket: string; count: number; amount: number }>;
    cash_summary: { incoming_verified: number; outgoing_paid: number; net_cash_movement: number };
};

type Props = PageProps<{
    report: Report;
    section: string;
    filters: { from: string; to: string; channel: string };
    permissions: { manage: boolean; tax: boolean; export: boolean };
}>;

const money = (value: number) => new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
}).format(value || 0);

export default function Dashboard({ auth, flash, report, filters, permissions, section }: Props) {
    const [data, setData] = useState(filters);
    const apply = (event: FormEvent) => {
        event.preventDefault();
        router.get(route('admin.finance.dashboard'), Object.fromEntries(Object.entries(data).filter(([, value]) => value !== '')), { preserveState: true, replace: true });
    };
    const query = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''))).toString();
    const cards = [
        ['Penjualan bersih', money(report.net_sales)],
        ['HPP', money(report.cogs)],
        ['Laba kotor', money(report.gross_profit)],
        ['Margin kotor', report.gross_margin_percent === null ? '—' : `${report.gross_margin_percent}%`],
        ['Biaya operasional', money(report.operating_expenses)],
        ['Laba operasional estimasi', money(report.operating_profit)],
        ['Pembayaran masuk', money(report.verified_incoming_payments)],
        ['Piutang', money(report.receivable)],
        ['Pajak terhitung', money(report.estimated_tax)],
        ['Pajak diverifikasi', money(report.verified_tax)],
        ['Pajak direkonsiliasi', money(report.reconciled_tax)],
        ['Pajak belum direkonsiliasi', money(report.pending_tax_unreconciled)],
    ];

    return (
        <AdminLayout user={auth.user} title="Keuangan dan Pajak">
            <FlashMessage flash={flash} />
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">{section === 'profit' ? 'Ringkasan Laba' : section === 'cash' ? 'Arus Kas' : section === 'period' ? 'Laporan per Periode' : 'Keuangan dan Pajak'}</h1>
                    <p className="mt-1 text-sm text-slate-500">Laporan operasional sederhana. Belum merupakan pembukuan akuntansi formal atau kepatuhan SAK/SPT.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {permissions.manage && <Link href={route('admin.finance.expenses')} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium">Biaya dan pembelian</Link>}
                    {permissions.tax && <Link href={route('admin.finance.tax')} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium">Konfigurasi pajak</Link>}
                    {permissions.export && <a href={`${route('admin.finance.export')}?${query}&format=csv`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">CSV</a>}
                    {permissions.export && <a href={`${route('admin.finance.export')}?${query}&format=xlsx`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">XLSX</a>}
                    <a href={`${route('admin.finance.report')}?${query}`} target="_blank" rel="noreferrer" className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Cetak laporan / PDF</a>
                </div>
            </div>

            {report.temporary && (
                <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
                    <p className="font-bold">PERHITUNGAN SEMENTARA</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                        {report.temporary_reasons.map((reason) => <li key={reason}>{reason}</li>)}
                    </ul>
                </div>
            )}

            <form onSubmit={apply} className="mb-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
                <div><label className="text-sm font-medium">Dari</label><input type="date" value={data.from} onChange={(event) => setData({ ...data, from: event.target.value })} className="mt-1 block w-full rounded-lg border-slate-300 text-sm" /></div>
                <div><label className="text-sm font-medium">Sampai</label><input type="date" value={data.to} onChange={(event) => setData({ ...data, to: event.target.value })} className="mt-1 block w-full rounded-lg border-slate-300 text-sm" /></div>
                <div><label className="text-sm font-medium">Kanal</label><select value={data.channel} onChange={(event) => setData({ ...data, channel: event.target.value })} className="mt-1 block w-full rounded-lg border-slate-300 text-sm"><option value="">Semua</option><option value="manual">Manual</option><option value="ekatalog">E-Katalog</option></select></div>
                <div className="flex items-end"><button className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">Terapkan</button></div>
            </form>

            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-lg font-bold text-slate-900">{value}</p>
                    </div>
                ))}
            </section>

            <section className="mt-6 grid gap-6 xl:grid-cols-2">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Penjualan dan laba per kanal</h2></div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[620px] text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3 text-left">Kanal</th><th className="px-4 py-3 text-right">Transaksi</th><th className="px-4 py-3 text-right">Bersih</th><th className="px-4 py-3 text-right">HPP</th><th className="px-4 py-3 text-right">Laba kotor</th></tr></thead>
                            <tbody className="divide-y divide-slate-100">{report.sales_by_channel.map((row) => <tr key={row.channel}><td className="px-4 py-3 font-medium">{row.channel}</td><td className="px-4 py-3 text-right">{row.transactions}</td><td className="px-4 py-3 text-right">{money(row.net_sales)}</td><td className="px-4 py-3 text-right">{money(row.cogs)}</td><td className="px-4 py-3 text-right font-semibold">{money(row.gross_profit)}</td></tr>)}</tbody>
                        </table>
                    </div>
                </div>
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Arus kas sederhana</h2></div>
                    <div className="grid grid-cols-3 gap-3 p-5">
                        <Metric label="Masuk terverifikasi" value={money(report.cash_summary.incoming_verified)} />
                        <Metric label="Keluar dibayar" value={money(report.cash_summary.outgoing_paid)} />
                        <Metric label="Pergerakan bersih" value={money(report.cash_summary.net_cash_movement)} />
                    </div>
                </div>
            </section>

            <section className="mt-6 grid gap-6 xl:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <h2 className="font-semibold">Rincian rumus laba</h2>
                    <dl className="mt-4 space-y-3 text-sm">
                        <Formula label="Penjualan bersih" value={`${money(report.gross_sales)} - ${money(report.returns_and_discounts)} = ${money(report.net_sales)}`} />
                        <Formula label="Laba kotor" value={`${money(report.net_sales)} - ${money(report.cogs)} = ${money(report.gross_profit)}`} />
                        <Formula label="Laba operasional estimasi" value={`${money(report.gross_profit)} - ${money(report.operating_expenses)} = ${money(report.operating_profit)}`} />
                        <Formula label="Arus kas keluar" value={money(report.outgoing_cash)} />
                        <p className="rounded bg-slate-50 p-3 text-xs text-slate-600">PPN tidak dikurangkan sebagai beban laba jika diperlakukan sebagai kewajiban. PPh badan hanya ditampilkan bila skema sah dan data dasar tersedia.</p>
                    </dl>
                </div>
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Umur piutang</h2></div>
                    <table className="w-full text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-4 py-3 text-left">Umur</th><th className="px-4 py-3 text-right">Jumlah</th><th className="px-4 py-3 text-right">Nilai</th></tr></thead><tbody>{report.receivable_aging.map((row) => <tr key={row.bucket} className="border-t"><td className="px-4 py-3">{row.bucket} hari</td><td className="px-4 py-3 text-right">{row.count}</td><td className="px-4 py-3 text-right">{money(row.amount)}</td></tr>)}</tbody></table>
                </div>
            </section>

            <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Grafik penjualan per periode</h2></div>
                <div className="flex min-h-40 items-end gap-3 overflow-x-auto p-5">
                    {report.sales_by_period.map((row) => {
                        const max = Math.max(...report.sales_by_period.map((item) => item.net_sales), 1);
                        const height = Math.round(row.net_sales / max * 120);
                        return <div key={row.period} className="flex min-w-16 flex-col items-center justify-end"><div title={`${row.period}: ${money(row.net_sales)}`} className="w-10 rounded-t bg-blue-600" style={{ height }} /><span className="mt-2 text-xs text-slate-500">{row.period.slice(5)}</span></div>;
                    })}
                    {report.sales_by_period.length === 0 && <p className="text-sm text-slate-500">Belum ada penjualan pada periode.</p>}
                </div>
            </section>
        </AdminLayout>
    );
}

function Metric({ label, value }: { label: string; value: string }) {
    return <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-sm font-bold">{value}</p></div>;
}

function Formula({ label, value }: { label: string; value: string }) {
    return <div><dt className="text-slate-500">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>;
}
