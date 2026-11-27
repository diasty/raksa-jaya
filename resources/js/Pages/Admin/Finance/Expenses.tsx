import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import Pagination from '@/Components/Admin/Pagination';
import { PageProps } from '@/types';
import { router, useForm } from '@inertiajs/react';
import { FormEvent, ReactNode, useState } from 'react';

type Expense = {
    id: number;
    transaction_date: string;
    vendor_name: string;
    document_number: string | null;
    account: { code: string; name: string };
    expense_type: string;
    description: string | null;
    amount: string;
    payment_method: string;
    status: string;
};

type Props = PageProps<{
    expenses: { data: Expense[]; links: { url: string | null; label: string; active: boolean }[] };
    accounts: Array<{ id: number; code: string; name: string; type: string }>;
    filters: Record<string, string>;
    permissions: { manage: boolean };
}>;

const money = (value: string) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value || 0));

export default function Expenses({ auth, flash, expenses, accounts, filters, permissions }: Props) {
    const [search, setSearch] = useState(filters.q ?? '');
    const form = useForm({
        idempotency_key: crypto.randomUUID(),
        transaction_date: new Date().toISOString().slice(0, 10),
        vendor_name: '',
        document_number: '',
        account_id: '',
        expense_type: 'operating',
        description: '',
        amount: '',
        payment_method: 'transfer',
        payment_reference: '',
        link_type: '',
        sales_transaction_id: '',
        product_id: '',
        document: null as File | null,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(route('admin.finance.expenses.store'), {
            forceFormData: true,
            onSuccess: () => {
                form.reset();
                form.setData('idempotency_key', crypto.randomUUID());
                form.setData('transaction_date', new Date().toISOString().slice(0, 10));
            },
        });
    };

    const applySearch = (event: FormEvent) => {
        event.preventDefault();
        router.get(route('admin.finance.expenses'), search ? { q: search } : {}, { preserveState: true, replace: true });
    };

    return (
        <AdminLayout user={auth.user} title="Biaya dan Pembelian">
            <FlashMessage flash={flash} />
            <div className="mb-6"><h1 className="text-2xl font-bold">Biaya dan pembelian</h1><p className="mt-1 text-sm text-slate-500">Bedakan biaya operasional, pembelian persediaan/aset, pengeluaran kas, dan pendapatan/beban lain.</p></div>
            {permissions.manage && (
                <form onSubmit={submit} className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-3">
                    <Field label="Tanggal"><input type="date" required value={form.data.transaction_date} onChange={(event) => form.setData('transaction_date', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></Field>
                    <Field label="Vendor"><input required value={form.data.vendor_name} onChange={(event) => form.setData('vendor_name', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></Field>
                    <Field label="Nomor bukti"><input value={form.data.document_number} onChange={(event) => form.setData('document_number', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></Field>
                    <Field label="Akun / kategori"><select required value={form.data.account_id} onChange={(event) => form.setData('account_id', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="">Pilih akun</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.code} · {account.name}</option>)}</select></Field>
                    <Field label="Jenis biaya"><select value={form.data.expense_type} onChange={(event) => form.setData('expense_type', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="operating">Biaya operasional</option><option value="expense">Pengeluaran</option><option value="purchase_inventory">Pembelian persediaan</option><option value="purchase_asset">Pembelian aset</option><option value="other_expense">Beban lain</option><option value="other_income">Pendapatan lain</option></select></Field>
                    <Field label="Jumlah (IDR)"><input type="number" min="0.01" step="0.01" required value={form.data.amount} onChange={(event) => form.setData('amount', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></Field>
                    <Field label="Metode pembayaran"><select value={form.data.payment_method} onChange={(event) => form.setData('payment_method', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="cash">Tunai</option><option value="transfer">Transfer</option><option value="card">Kartu</option><option value="other">Lainnya</option></select></Field>
                    <Field label="Referensi pembayaran"><input value={form.data.payment_reference} onChange={(event) => form.setData('payment_reference', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></Field>
                    <Field label="Dokumen pendukung"><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => form.setData('document', event.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm" /></Field>
                    <div className="md:col-span-3"><Field label="Uraian"><textarea rows={2} value={form.data.description} onChange={(event) => form.setData('description', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></Field></div>
                    <div className="md:col-span-3 flex justify-end"><button disabled={form.processing} className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white">Simpan draft</button></div>
                </form>
            )}
            <form onSubmit={applySearch} className="mb-4 flex gap-2"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari vendor, bukti, atau uraian" className="w-full max-w-md rounded-lg border-slate-300" /><button className="rounded-lg border border-slate-300 px-4 text-sm">Cari</button></form>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3 text-left">Tanggal / vendor</th><th className="px-4 py-3 text-left">Akun</th><th className="px-4 py-3 text-left">Jenis</th><th className="px-4 py-3 text-right">Jumlah</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Aksi</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">{expenses.data.map((expense) => <tr key={expense.id}><td className="px-4 py-3"><p className="font-medium">{expense.vendor_name}</p><p className="text-xs text-slate-500">{expense.transaction_date} · {expense.document_number ?? 'Tanpa nomor bukti'}</p></td><td className="px-4 py-3">{expense.account.code} · {expense.account.name}</td><td className="px-4 py-3">{expense.expense_type}</td><td className="px-4 py-3 text-right font-semibold">{money(expense.amount)}</td><td className="px-4 py-3">{expense.status}</td><td className="px-4 py-3 text-right">{permissions.manage && expense.status === 'draft' && <button onClick={() => router.post(route('admin.finance.expenses.verify', expense.id))} className="text-sm font-medium text-blue-700">Verifikasi</button>}</td></tr>)}</tbody>
                </table></div>
                <div className="border-t p-4"><Pagination links={expenses.links} /></div>
            </div>
        </AdminLayout>
    );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
    return <label className="text-sm font-medium text-slate-700"><span>{label}</span>{children}</label>;
}
