import AdminLayout from '@/Components/Admin/AdminLayout';
import Pagination from '@/Components/Admin/Pagination';
import { PageProps } from '@/types';
import { Link } from '@inertiajs/react';

type Item = { sku: string | null; name: string; quantity: string; unit: string; cost_unit_price: number | null };
type Transaction = { id: number; transaction_number: string; order_date: string; cost_complete: boolean; cost_total: number; items: Item[] };
type Props = PageProps<{ transactions: { data: Transaction[]; links: { url: string | null; label: string; active: boolean }[] } }>;

const money = (value: number | null) => value === null ? 'Belum diisi' : new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);

export default function Cogs({ auth, transactions }: Props) {
    return (
        <AdminLayout user={auth.user} title="HPP">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-900">HPP / Cost Snapshot</h1>
                <p className="mt-1 text-sm text-slate-500">HPP dicatat pada item transaksi dan tidak diambil dari harga katalog. Data yang kosong membuat laporan laba bersifat sementara.</p>
            </div>
            <div className="space-y-4">
                {transactions.data.map((transaction) => (
                    <section key={transaction.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                            <div><Link href={route('admin.sales.show', transaction.id)} className="font-semibold text-blue-700">{transaction.transaction_number}</Link><p className="text-sm text-slate-500">{transaction.order_date}</p></div>
                            <div className="text-right"><p className="font-bold">{money(transaction.cost_total)}</p><p className={transaction.cost_complete ? 'text-xs text-emerald-700' : 'text-xs text-amber-700'}>{transaction.cost_complete ? 'HPP lengkap' : 'HPP belum lengkap'}</p></div>
                        </header>
                        <div className="divide-y divide-slate-100">
                            {transaction.items.map((item, index) => <div key={`${item.sku ?? item.name}-${index}`} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm"><span>{item.sku ? `${item.sku} · ` : ''}{item.name} <span className="text-slate-500">({item.quantity} {item.unit})</span></span><span>{money(item.cost_unit_price)} / unit</span></div>)}
                        </div>
                    </section>
                ))}
                {transactions.data.length === 0 && <p className="rounded-xl border border-slate-200 bg-white p-6 text-slate-500">Belum ada transaksi untuk ditinjau.</p>}
            </div>
            <div className="mt-5"><Pagination links={transactions.links} /></div>
        </AdminLayout>
    );
}
