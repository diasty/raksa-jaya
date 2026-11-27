import AdminLayout from '@/Components/Admin/AdminLayout';
import Pagination from '@/Components/Admin/Pagination';
import { PageProps } from '@/types';
import { Link } from '@inertiajs/react';

type PaymentRow = { date: string; amount: number; method: string; reference: string | null; verified: boolean };
type TransactionRow = {
    id: number;
    transaction_number: string;
    customer_name: string;
    grand_total: number;
    received: number;
    credits: number;
    balance: number;
    payments: PaymentRow[];
};
type Props = PageProps<{ transactions: { data: TransactionRow[]; links: { url: string | null; label: string; active: boolean }[]; total: number } }>;

const money = (value: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value || 0);

export default function Payments({ auth, transactions }: Props) {
    return (
        <AdminLayout user={auth.user} title="Pembayaran dan Piutang">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-900">Pembayaran &amp; Piutang</h1>
                <p className="mt-1 text-sm text-slate-500">Saldo = nilai tagihan - nota kredit - pembayaran terverifikasi. Draft dan transaksi batal tidak ditampilkan.</p>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[850px] text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                        <tr><th className="px-4 py-3">Transaksi / Pelanggan</th><th className="px-4 py-3 text-right">Tagihan</th><th className="px-4 py-3 text-right">Pembayaran terverifikasi</th><th className="px-4 py-3 text-right">Kredit</th><th className="px-4 py-3 text-right">Piutang</th><th className="px-4 py-3">Pembayaran terakhir</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {transactions.data.map((transaction) => (
                            <tr key={transaction.id}>
                                <td className="px-4 py-4"><Link className="font-semibold text-blue-700" href={route('admin.sales.show', transaction.id)}>{transaction.transaction_number}</Link><p className="mt-1 text-slate-500">{transaction.customer_name}</p></td>
                                <td className="px-4 py-4 text-right">{money(transaction.grand_total)}</td>
                                <td className="px-4 py-4 text-right">{money(transaction.received)}</td>
                                <td className="px-4 py-4 text-right">{money(transaction.credits)}</td>
                                <td className="px-4 py-4 text-right font-semibold">{money(transaction.balance)}</td>
                                <td className="px-4 py-4">
                                    {transaction.payments[0] ? <>{transaction.payments[0].date} · {money(transaction.payments[0].amount)} <span className={transaction.payments[0].verified ? 'text-emerald-700' : 'text-amber-700'}>({transaction.payments[0].verified ? 'terverifikasi' : 'menunggu'})</span></> : 'Belum ada'}
                                </td>
                            </tr>
                        ))}
                        {transactions.data.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Belum ada transaksi aktif.</td></tr>}
                    </tbody>
                </table>
            </div>
            <div className="mt-5"><Pagination links={transactions.links} /></div>
        </AdminLayout>
    );
}
