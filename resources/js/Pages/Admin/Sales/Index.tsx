import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import Pagination from '@/Components/Admin/Pagination';
import { PageProps } from '@/types';
import { Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

type SaleRow = {
    id: number;
    transaction_number: string;
    order_date: string;
    customer_name: string;
    channel: string;
    status: string;
    fulfillment_status: string;
    grand_total: number;
    verified_payments: number;
    credits: number;
    entered_by: string | null;
};

type IndexProps = PageProps<{
    transactions: {
        data: SaleRow[];
        links: { url: string | null; label: string; active: boolean }[];
        total: number;
    };
    stats: { orders: number; value: number; received: number; receivable: number; incomplete: number };
    filters: { from: string; to: string; customer: string; status: string; channel: string; credit_type: string; q: string };
    permissions: { create: boolean; export: boolean };
}>;

const money = (value: number) => new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
}).format(value || 0);

const statusLabel: Record<string, string> = {
    draft: 'Draft',
    confirmed: 'Dikonfirmasi',
    partially_paid: 'Sebagian dibayar',
    paid: 'Lunas',
    cancelled: 'Dibatalkan',
    returned: 'Dikembalikan',
};

export default function Index({ auth, flash, transactions, stats, filters, permissions }: IndexProps) {
    const [data, setData] = useState(filters);
    const applyFilters = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const params = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== ''));
        router.get(route('admin.sales.index'), params, { preserveState: true, preserveScroll: true, replace: true });
    };
    const cards = [
        ['Total transaksi', stats.orders.toLocaleString('id-ID')],
        ['Nilai transaksi bersih', money(stats.value)],
        ['Pembayaran terverifikasi', money(stats.received)],
        ['Piutang berjalan', money(stats.receivable)],
        ['Belum lengkap (draft / HPP)', stats.incomplete.toLocaleString('id-ID')],
    ];
    const exportQuery = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''))).toString();

    return (
        <AdminLayout user={auth.user} title="Transaksi penjualan">
            <FlashMessage flash={flash} />
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Transaksi penjualan</h1>
                    <p className="mt-1 text-sm text-slate-500">Pencatatan manual transaksi kanal MANUAL dan E-KATALOG.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {permissions.export && <a href={`${route('admin.sales.export')}?${exportQuery}&format=csv`} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium">Ekspor CSV</a>}
                    {permissions.export && <a href={`${route('admin.sales.export')}?${exportQuery}&format=xlsx`} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium">Ekspor XLSX</a>}
                    <a href={`${route('admin.sales.report')}?${exportQuery}`} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium">Cetak ringkasan / PDF</a>
                    {permissions.create && <Link href={route('admin.sales.create')} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">Tambah transaksi</Link>}
                </div>
            </div>
            <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                Nilai pesanan, kas masuk, dan pendapatan yang diakui adalah hal berbeda. Data E-Katalog dicatat staf dari dokumen transaksi; tidak ada sinkronisasi platform.
            </div>
            <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                {cards.map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="text-xs font-medium text-slate-500">{label}</p>
                        <p className="mt-2 text-xl font-bold text-slate-900">{value}</p>
                    </div>
                ))}
            </section>
            <form onSubmit={applyFilters} className="mb-5 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                    <label className="mb-1 block text-sm font-medium">Tanggal dari</label>
                    <input type="date" value={data.from} onChange={(event) => setData({ ...data, from: event.target.value })} className="block w-full rounded-lg border-slate-300 text-sm" />
                </div>
                <div>
                    <label className="mb-1 block text-sm font-medium">Tanggal sampai</label>
                    <input type="date" value={data.to} onChange={(event) => setData({ ...data, to: event.target.value })} className="block w-full rounded-lg border-slate-300 text-sm" />
                </div>
                <div>
                    <label className="mb-1 block text-sm font-medium">Pelanggan</label>
                    <input value={data.customer} onChange={(event) => setData({ ...data, customer: event.target.value })} maxLength={150} className="block w-full rounded-lg border-slate-300 text-sm" />
                </div>
                <div>
                    <label className="mb-1 block text-sm font-medium">Kanal</label>
                    <select value={data.channel} onChange={(event) => setData({ ...data, channel: event.target.value })} className="block w-full rounded-lg border-slate-300 text-sm">
                        <option value="">Semua kanal</option><option value="manual">MANUAL</option><option value="ekatalog">E-KATALOG</option>
                    </select>
                </div>
                <div>
                    <label className="mb-1 block text-sm font-medium">Status transaksi</label>
                    <select value={data.status} onChange={(event) => setData({ ...data, status: event.target.value })} className="block w-full rounded-lg border-slate-300 text-sm">
                        <option value="">Semua status</option>
                        {Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                </div>
                <div>
                    <label className="mb-1 block text-sm font-medium">Jenis retur/koreksi</label>
                    <select value={data.credit_type} onChange={(event) => setData({ ...data, credit_type: event.target.value })} className="block w-full rounded-lg border-slate-300 text-sm">
                        <option value="">Semua</option><option value="return">Retur</option><option value="correction">Koreksi</option>
                    </select>
                </div>
                <div className="sm:col-span-2">
                    <label className="mb-1 block text-sm font-medium">Cari nomor transaksi / referensi</label>
                    <input value={data.q} onChange={(event) => setData({ ...data, q: event.target.value })} maxLength={150} placeholder="Nomor internal, dokumen, pesanan E-Katalog, pelanggan" className="block w-full rounded-lg border-slate-300 text-sm" />
                </div>
                <div className="flex items-end gap-2">
                    <button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">Terapkan</button>
                    <button type="button" onClick={() => { setData({ from: '', to: '', customer: '', status: '', channel: '', credit_type: '', q: '' }); router.get(route('admin.sales.index')); }} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm">Reset</button>
                </div>
            </form>

            <p className="mb-3 text-sm text-slate-500">{transactions.total} transaksi ditemukan</p>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                            <tr><th className="px-5 py-3">Nomor / tanggal</th><th className="px-5 py-3">Pelanggan / kanal</th><th className="px-5 py-3">Nilai / saldo</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Aksi</th></tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {transactions.data.map((transaction) => {
                                const due = ['draft', 'cancelled'].includes(transaction.status)
                                    ? 0
                                    : transaction.grand_total - transaction.credits - transaction.verified_payments;
                                return (
                                    <tr key={transaction.id}>
                                        <td className="px-5 py-4">
                                            <Link href={route('admin.sales.show', transaction.id)} className="font-semibold text-blue-700">{transaction.transaction_number}</Link>
                                            <p className="mt-1 text-xs text-slate-500">{transaction.order_date}</p>
                                        </td>
                                        <td className="px-5 py-4">
                                            <p className="font-medium">{transaction.customer_name}</p>
                                            <p className="mt-1 text-xs text-slate-500">{transaction.channel.toUpperCase()} · dicatat {transaction.entered_by ?? '—'}</p>
                                        </td>
                                        <td className="px-5 py-4">
                                            <p className="font-semibold">{money(transaction.grand_total)}</p>
                                            <p className="mt-1 text-xs text-slate-500">Saldo {money(Math.max(due, 0))}</p>
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium">{statusLabel[transaction.status] ?? transaction.status}</span>
                                            <p className="mt-2 text-xs text-slate-500">Pemenuhan: {transaction.fulfillment_status}</p>
                                        </td>
                                        <td className="px-5 py-4 text-right"><Link href={route('admin.sales.show', transaction.id)} className="font-medium text-blue-700">Detail</Link></td>
                                    </tr>
                                );
                            })}
                            {transactions.data.length === 0 && <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">Belum ada transaksi yang sesuai filter.</td></tr>}
                        </tbody>
                    </table>
                </div>
                <div className="border-t border-slate-100 p-4"><Pagination links={transactions.links} /></div>
            </div>
        </AdminLayout>
    );
}
