import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import { PageProps } from '@/types';
import { Link, router, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type SaleDetail = {
    id: number;
    transaction_number: string;
    order_date: string;
    invoice_date: string | null;
    channel: string;
    customer_name: string;
    customer_type: string;
    customer_contact: string | null;
    customer_address: string | null;
    document_number: string | null;
    external_order_number: string | null;
    external_reference_url: string | null;
    notes: string | null;
    payment_term_days: number;
    due_date: string | null;
    status: string;
    fulfillment_status: string;
    subtotal: number;
    line_discount_total: number;
    discount_total: number;
    extra_charge_total: number;
    tax_total: number;
    grand_total: number;
    cost_total: number;
    cost_complete: boolean;
    balance_due: number;
    verified_payments_total: number;
    credits_total: number;
    entered_by: string | null;
    items: Array<{
        id: number;
        product_id: number | null;
        sku: string | null;
        product_name: string;
        brand: string | null;
        model: string | null;
        quantity: string;
        unit: string;
        unit_price: number;
        line_subtotal: number;
        line_discount: number;
        transaction_discount_allocated: number;
        extra_charge_allocated: number;
        taxable_base: number;
        tax_allocated: number;
        line_total: number;
        cost_unit_price: number | null;
    }>;
    tax_components: Array<{ id: number; name: string; rate_basis_points: number | null; tax_base: number; amount: number }>;
    payments: Array<{
        id: number;
        payment_number: string;
        payment_date: string;
        amount: number;
        method: string;
        reference_number: string | null;
        cash_account: string | null;
        is_verified: boolean;
        recorded_by: string | null;
    }>;
    credit_notes: Array<{ id: number; credit_number: string; type: string; credit_date: string; amount: number; reason: string }>;
    attachments: Array<{ id: number; category: string; original_name: string; size: number; payment_id: number | null; download_url: string }>;
    audit_events: Array<{ action: string; actor: string; reason: string | null; before: object | null; after: object | null; created_at: string }>;
};

type ShowProps = PageProps<{
    transaction: SaleDetail;
    today: string;
    permissions: {
        edit: boolean;
        confirm: boolean;
        cancel: boolean;
        payment: boolean;
        verifyPayment: boolean;
        credit: boolean;
        fulfillment: boolean;
        attachment: boolean;
        print: boolean;
    };
}>;

const money = (value: number) => new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
}).format(value || 0);

const labels: Record<string, string> = {
    draft: 'Draft',
    confirmed: 'Dikonfirmasi',
    partially_paid: 'Sebagian dibayar',
    paid: 'Lunas',
    cancelled: 'Dibatalkan',
    returned: 'Dikembalikan',
    invoice: 'Invoice',
    receipt: 'Kuitansi',
    transfer_proof: 'Bukti transfer',
    po_spk: 'PO / SPK',
    bast: 'BAST',
    tax_document: 'Dokumen pajak',
    ekatalog_proof: 'Bukti E-Katalog',
    other: 'Lainnya',
    cash: 'Tunai',
    transfer: 'Transfer',
};

const newUuid = () => {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
        const value = Math.floor(Math.random() * 16);
        return (char === 'x' ? value : (value & 0x3) | 0x8).toString(16);
    });
};

export default function Show({ auth, flash, transaction, today, permissions }: ShowProps) {
    const paymentForm = useForm({
        idempotency_key: newUuid(),
        payment_date: today,
        amount: '',
        method: 'transfer',
        reference_number: '',
        cash_account: '',
        is_verified: false,
    });
    const creditForm = useForm({
        idempotency_key: newUuid(),
        type: 'return',
        credit_date: today,
        amount: '',
        reason: '',
    });
    const documentForm = useForm({
        category: 'invoice',
        payment_id: '',
        document: null as File | null,
    });
    const active = ['confirmed', 'partially_paid', 'paid'].includes(transaction.status);

    const confirmTransaction = () => {
        if (window.confirm('Konfirmasi transaksi? Setelah dikonfirmasi, rincian item tidak dapat diedit; koreksi menggunakan nota kredit.')) {
            router.post(route('admin.sales.confirm', transaction.id));
        }
    };

    const cancelTransaction = () => {
        const reason = window.prompt('Masukkan alasan pembatalan (wajib):');
        if (reason && reason.trim().length >= 5) {
            router.post(route('admin.sales.cancel', transaction.id), { reason: reason.trim() });
        } else if (reason !== null) {
            window.alert('Alasan pembatalan minimal 5 karakter.');
        }
    };

    const addPayment = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        paymentForm.post(route('admin.sales.payments.store', transaction.id), {
            onSuccess: () => {
                paymentForm.reset();
                paymentForm.setData('idempotency_key', newUuid());
                paymentForm.setData('payment_date', today);
                paymentForm.setData('method', 'transfer');
            },
        });
    };

    const addCredit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        creditForm.post(route('admin.sales.credits.store', transaction.id), {
            onSuccess: () => {
                creditForm.reset();
                creditForm.setData('idempotency_key', newUuid());
                creditForm.setData('credit_date', today);
                creditForm.setData('type', 'return');
            },
        });
    };

    const uploadDocument = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        documentForm.post(route('admin.sales.attachments.store', transaction.id), {
            forceFormData: true,
            onSuccess: () => documentForm.reset(),
        });
    };

    return (
        <AdminLayout user={auth.user} title={transaction.transaction_number}>
            <FlashMessage flash={flash} />
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <Link href={route('admin.sales.index')} className="text-sm font-medium text-blue-700">← Kembali ke transaksi</Link>
                    <h1 className="mt-3 text-2xl font-bold text-slate-900">{transaction.transaction_number}</h1>
                    <p className="mt-1 text-sm text-slate-500">{transaction.channel.toUpperCase()} · {transaction.order_date} · dicatat oleh {transaction.entered_by ?? '—'}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {permissions.print && transaction.status !== 'draft' && <a href={route('admin.sales.print', transaction.id)} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium">Cetak invoice / simpan PDF</a>}
                    {permissions.print && transaction.payments.length > 0 && <a href={route('admin.sales.receipt', transaction.id)} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium">Cetak kuitansi</a>}
                    {permissions.edit && transaction.status === 'draft' && <Link href={route('admin.sales.edit', transaction.id)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium">Ubah draft</Link>}
                    {permissions.confirm && transaction.status === 'draft' && <button type="button" onClick={confirmTransaction} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Konfirmasi</button>}
                    {permissions.cancel && ['draft', 'confirmed'].includes(transaction.status) && <button type="button" onClick={cancelTransaction} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700">Batalkan</button>}
                </div>
            </div>
            <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Metric label="Status transaksi" value={labels[transaction.status] ?? transaction.status} />
                <Metric label="Nilai transaksi" value={money(transaction.grand_total)} />
                <Metric label="Pembayaran terverifikasi" value={money(transaction.verified_payments_total)} />
                <Metric
                    label={transaction.status === 'draft'
                        ? 'Draft belum ditagihkan'
                        : transaction.balance_due < 0
                            ? 'Kredit / pengembalian perlu ditindaklanjuti'
                            : 'Piutang berjalan'}
                    value={money(transaction.status === 'draft' ? transaction.grand_total : Math.abs(transaction.balance_due))}
                />
            </div>
            {!transaction.cost_complete && transaction.status !== 'draft' && (
                <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    HPP belum lengkap. Laporan laba/rugi untuk transaksi ini bersifat sementara dan tidak menggunakan harga katalog sebagai HPP.
                </div>
            )}
            {transaction.external_reference_url && (
                <div className="mb-6 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">
                    Nomor pesanan eksternal: <strong>{transaction.external_order_number ?? '—'}</strong>
                    {' · '}<a href={transaction.external_reference_url} target="_blank" rel="noreferrer" className="underline">Buka tautan referensi</a>
                    <p className="mt-1 text-xs">Pencatatan E-Katalog dilakukan staf berdasarkan dokumen; tautan ini tidak menyinkronkan data platform.</p>
                </div>
            )}

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
                <div className="space-y-6">
                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                        <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Rincian item (snapshot)</h2></div>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[700px] text-left text-sm">
                                <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Item</th><th className="px-4 py-3">Kuantitas</th><th className="px-4 py-3 text-right">Harga satuan</th><th className="px-4 py-3 text-right">Diskon</th><th className="px-4 py-3 text-right">Dasar pajak</th><th className="px-4 py-3 text-right">Total baris</th></tr></thead>
                                <tbody className="divide-y divide-slate-100">
                                    {transaction.items.map((item) => (
                                        <tr key={item.id}>
                                            <td className="px-4 py-3"><p className="font-medium">{item.product_name}</p><p className="mt-1 text-xs text-slate-500">{[item.brand, item.model, item.sku].filter(Boolean).join(' · ') || (item.product_id ? 'Produk katalog' : 'Item bebas')}</p></td>
                                            <td className="px-4 py-3">{item.quantity} {item.unit}</td>
                                            <td className="px-4 py-3 text-right">{money(item.unit_price)}</td>
                                            <td className="px-4 py-3 text-right">{money(item.line_discount + item.transaction_discount_allocated)}</td>
                                            <td className="px-4 py-3 text-right">{money(item.taxable_base)}</td>
                                            <td className="px-4 py-3 text-right font-semibold">{money(item.line_total)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="space-y-2 border-t border-slate-100 p-5 text-sm">
                            <Total label="Subtotal item" value={transaction.subtotal} />
                            <Total label="Diskon baris" value={transaction.line_discount_total} negative />
                            <Total label="Diskon transaksi" value={transaction.discount_total} negative />
                            <Total label="Biaya tambahan" value={transaction.extra_charge_total} />
                            {transaction.tax_components.map((tax) => <Total key={tax.id} label={`${tax.name}${tax.rate_basis_points === null ? '' : ` · ${(tax.rate_basis_points / 100).toFixed(2)}%`}`} value={tax.amount} />)}
                            <Total label="Total transaksi" value={transaction.grand_total} strong />
                            <Total label={transaction.cost_complete ? 'Total HPP (snapshot)' : 'HPP tercatat, belum lengkap'} value={transaction.cost_total} />
                        </div>
                    </section>

                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <h2 className="mb-4 font-semibold">Informasi pelanggan dan dokumen</h2>
                        <dl className="grid gap-4 text-sm sm:grid-cols-2">
                            <Detail label="Pelanggan" value={`${transaction.customer_name} · ${labels[transaction.customer_type] ?? transaction.customer_type}`} />
                            <Detail label="Kontak" value={transaction.customer_contact || '—'} />
                            <Detail label="Alamat" value={transaction.customer_address || '—'} />
                            <Detail label="Dokumen internal" value={transaction.document_number || '—'} />
                            <Detail label="Invoice / jatuh tempo" value={`${transaction.invoice_date ?? '—'} / ${transaction.due_date ?? '—'} (${transaction.payment_term_days} hari)`} />
                            <Detail label="Catatan" value={transaction.notes || '—'} />
                        </dl>
                    </section>

                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                        <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Pembayaran</h2></div>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[620px] text-left text-sm">
                                <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Tanggal / nomor</th><th className="px-4 py-3">Metode / referensi</th><th className="px-4 py-3 text-right">Jumlah</th><th className="px-4 py-3">Verifikasi</th></tr></thead>
                                <tbody className="divide-y divide-slate-100">
                                    {transaction.payments.map((payment) => (
                                        <tr key={payment.id}>
                                            <td className="px-4 py-3">{payment.payment_date}<p className="mt-1 text-xs text-slate-500">{payment.payment_number}</p></td>
                                            <td className="px-4 py-3">{labels[payment.method] ?? payment.method}<p className="mt-1 text-xs text-slate-500">{payment.reference_number || payment.cash_account || '—'}</p></td>
                                            <td className="px-4 py-3 text-right font-medium">{money(payment.amount)}</td>
                                            <td className="px-4 py-3">{payment.is_verified ? <span className="text-emerald-700">Terverifikasi</span> : permissions.verifyPayment ? <button type="button" onClick={() => router.post(route('admin.sales.payments.verify', [transaction.id, payment.id]))} className="font-medium text-blue-700">Verifikasi</button> : <span className="text-slate-500">Menunggu verifikasi</span>}</td>
                                        </tr>
                                    ))}
                                    {transaction.payments.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-500">Belum ada pembayaran.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                        <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Nota kredit / retur / koreksi</h2></div>
                        <div className="divide-y divide-slate-100">
                            {transaction.credit_notes.map((credit) => (
                                <div key={credit.id} className="flex flex-wrap justify-between gap-3 px-5 py-4 text-sm">
                                    <div><p className="font-medium">{credit.credit_number} · {credit.type === 'return' ? 'Retur' : 'Koreksi'}</p><p className="mt-1 text-slate-500">{credit.credit_date} · {credit.reason}</p></div>
                                    <strong>{money(credit.amount)}</strong>
                                </div>
                            ))}
                            {transaction.credit_notes.length === 0 && <p className="px-5 py-5 text-sm text-slate-500">Belum ada nota kredit.</p>}
                        </div>
                    </section>
                </div>

                <aside className="space-y-6">
                    {permissions.payment && active && transaction.balance_due > 0 && (
                        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                            <h2 className="mb-4 font-semibold">Catat pembayaran</h2>
                            <form onSubmit={addPayment} className="space-y-3">
                                <div><InputLabel htmlFor="payment_date" value="Tanggal" /><input id="payment_date" type="date" required value={paymentForm.data.payment_date} onChange={(event) => paymentForm.setData('payment_date', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /><InputError message={paymentForm.errors.payment_date} /></div>
                                <div><InputLabel htmlFor="payment_amount" value="Jumlah (IDR)" /><input id="payment_amount" type="number" min="1" max={transaction.balance_due} required value={paymentForm.data.amount} onChange={(event) => paymentForm.setData('amount', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /><InputError message={paymentForm.errors.amount} /></div>
                                <div><InputLabel htmlFor="payment_method" value="Metode" /><select id="payment_method" value={paymentForm.data.method} onChange={(event) => paymentForm.setData('method', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="cash">Tunai</option><option value="transfer">Transfer</option><option value="other">Lainnya</option></select></div>
                                <div><InputLabel htmlFor="payment_reference" value="Nomor referensi" /><input id="payment_reference" value={paymentForm.data.reference_number} onChange={(event) => paymentForm.setData('reference_number', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></div>
                                <div><InputLabel htmlFor="cash_account" value="Rekening / kas" /><input id="cash_account" value={paymentForm.data.cash_account} onChange={(event) => paymentForm.setData('cash_account', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></div>
                                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={paymentForm.data.is_verified} onChange={(event) => paymentForm.setData('is_verified', event.target.checked)} className="rounded border-slate-300" />Sudah diverifikasi (masuk perhitungan pembayaran)</label>
                                <button disabled={paymentForm.processing} className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Simpan pembayaran</button>
                            </form>
                        </section>
                    )}
                    {permissions.credit && active && transaction.credits_total < transaction.grand_total && (
                        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                            <h2 className="mb-1 font-semibold">Retur / koreksi</h2>
                            <p className="mb-4 text-xs text-slate-500">Membuat nota kredit; tidak menghapus transaksi yang sudah dikonfirmasi.</p>
                            <form onSubmit={addCredit} className="space-y-3">
                                <div><InputLabel htmlFor="credit_type" value="Jenis" /><select id="credit_type" value={creditForm.data.type} onChange={(event) => creditForm.setData('type', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="return">Retur</option><option value="correction">Koreksi</option></select></div>
                                <div><InputLabel htmlFor="credit_date" value="Tanggal" /><input id="credit_date" type="date" required value={creditForm.data.credit_date} onChange={(event) => creditForm.setData('credit_date', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></div>
                                <div><InputLabel htmlFor="credit_amount" value="Jumlah nota kredit (IDR)" /><input id="credit_amount" type="number" min="1" max={transaction.grand_total - transaction.credits_total} required value={creditForm.data.amount} onChange={(event) => creditForm.setData('amount', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /><InputError message={creditForm.errors.amount} /></div>
                                <div><InputLabel htmlFor="credit_reason" value="Alasan / dokumen pembalik" /><textarea id="credit_reason" rows={3} minLength={5} required value={creditForm.data.reason} onChange={(event) => creditForm.setData('reason', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /><InputError message={creditForm.errors.reason} /></div>
                                <button disabled={creditForm.processing} className="w-full rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 disabled:opacity-50">Terbitkan nota kredit</button>
                            </form>
                        </section>
                    )}
                    {permissions.fulfillment && active && (
                        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                            <h2 className="mb-3 font-semibold">Status pemenuhan</h2>
                            <select value={transaction.fulfillment_status} onChange={(event) => router.patch(route('admin.sales.fulfillment', transaction.id), { fulfillment_status: event.target.value })} className="block w-full rounded-lg border-slate-300">
                                <option value="pending">Menunggu</option><option value="processing">Diproses</option><option value="shipped">Dikirim</option><option value="completed">Selesai</option><option value="cancelled">Dibatalkan</option>
                            </select>
                            <p className="mt-2 text-xs text-slate-500">Status pengiriman terpisah dari status pembayaran.</p>
                        </section>
                    )}
                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <h2 className="mb-1 font-semibold">Dokumen pendukung privat</h2>
                        <p className="mb-4 text-xs text-slate-500">PDF, JPG, atau PNG · maksimum 10 MB per file. Unduhan hanya tersedia untuk admin.</p>
                        {permissions.attachment && <form onSubmit={uploadDocument} className="space-y-3">
                            <div><InputLabel htmlFor="document_category" value="Jenis dokumen" /><select id="document_category" value={documentForm.data.category} onChange={(event) => documentForm.setData('category', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300">
                                {['invoice', 'receipt', 'transfer_proof', 'po_spk', 'bast', 'tax_document', 'ekatalog_proof', 'other'].map((category) => <option key={category} value={category}>{labels[category]}</option>)}
                            </select></div>
                            <div><InputLabel htmlFor="payment_document" value="Tautkan ke pembayaran (opsional)" /><select id="payment_document" value={documentForm.data.payment_id} onChange={(event) => documentForm.setData('payment_id', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="">Dokumen transaksi</option>{transaction.payments.map((payment) => <option key={payment.id} value={payment.id}>{payment.payment_number}</option>)}</select></div>
                            <div><InputLabel htmlFor="document" value="Pilih file" /><input id="document" type="file" accept=".pdf,.jpg,.jpeg,.png" required onChange={(event) => documentForm.setData('document', event.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm" /><InputError message={documentForm.errors.document} /></div>
                            <button disabled={documentForm.processing} className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold disabled:opacity-50">Unggah privat</button>
                        </form>}
                        <div className="mt-4 divide-y divide-slate-100">
                            {permissions.attachment && transaction.attachments.map((attachment) => (
                                <a key={attachment.id} href={attachment.download_url} className="flex justify-between gap-2 py-3 text-sm text-blue-700">
                                    <span>{attachment.original_name}<span className="mt-1 block text-xs text-slate-500">{labels[attachment.category] ?? attachment.category}{attachment.payment_id ? ' · bukti pembayaran' : ''}</span></span>
                                    <span>{(attachment.size / 1024).toFixed(0)} KB</span>
                                </a>
                            ))}
                            {transaction.attachments.length === 0 && <p className="pt-3 text-sm text-slate-500">Belum ada dokumen.</p>}
                        </div>
                    </section>
                </aside>
            </div>

            <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-4 font-semibold">Audit trail</h2>
                <div className="space-y-3">
                    {transaction.audit_events.map((event, index) => (
                        <div key={`${event.action}-${index}`} className="border-l-2 border-blue-200 pl-4 text-sm">
                            <p className="font-medium">{event.action.replaceAll('_', ' ')} <span className="font-normal text-slate-500">· {event.actor} · {event.created_at}</span></p>
                            {event.reason && <p className="mt-1 text-slate-600">Alasan: {event.reason}</p>}
                            {(event.before || event.after) && <pre className="mt-2 overflow-auto rounded bg-slate-50 p-2 text-xs text-slate-600">{JSON.stringify({ sebelum: event.before, sesudah: event.after }, null, 2)}</pre>}
                        </div>
                    ))}
                    {transaction.audit_events.length === 0 && <p className="text-sm text-slate-500">Belum ada aktivitas.</p>}
                </div>
            </section>
        </AdminLayout>
    );
}

function Metric({ label, value }: { label: string; value: string }) {
    return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 font-semibold">{value}</p></div>;
}

function Total({ label, value, negative = false, strong = false }: { label: string; value: number; negative?: boolean; strong?: boolean }) {
    return <div className={`flex justify-between gap-3 ${strong ? 'border-t border-slate-200 pt-3 text-base font-bold' : 'text-slate-600'}`}><span>{label}</span><span>{negative ? '−' : ''}{money(value)}</span></div>;
}

function Detail({ label, value }: { label: string; value: string }) {
    return <div><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 whitespace-pre-line font-medium text-slate-800">{value}</dd></div>;
}
