import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import { PageProps } from '@/types';
import { Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type ProductOption = {
    id: number;
    name: string;
    brand: string | null;
    model: string | null;
    catalog_price: number | null;
};

type ItemData = {
    product_id: string;
    sku: string;
    product_name: string;
    brand: string;
    model: string;
    quantity: string;
    unit: string;
    unit_price: string;
    line_discount: string;
    cost_unit_price: string;
};

type TaxData = { name: string; rate_percent: string; amount: string };

type TransactionData = {
    id: number;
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
    transaction_discount: number;
    extra_charges: number;
    items: ItemData[];
    tax_components: TaxData[];
};

type FormProps = PageProps<{
    transaction: TransactionData | null;
    products: ProductOption[];
    today: string;
}>;

const emptyItem = (): ItemData => ({
    product_id: '',
    sku: '',
    product_name: '',
    brand: '',
    model: '',
    quantity: '1',
    unit: 'unit',
    unit_price: '',
    line_discount: '0',
    cost_unit_price: '',
});

const emptyTax = (): TaxData => ({ name: '', rate_percent: '', amount: '0' });

const money = (value: number) => new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
}).format(value || 0);

export default function Form({ auth, flash, transaction, products, today }: FormProps) {
    const { data, setData, post, put, processing, errors } = useForm({
        order_date: transaction?.order_date ?? today,
        invoice_date: transaction?.invoice_date ?? '',
        channel: transaction?.channel ?? 'manual',
        customer_name: transaction?.customer_name ?? '',
        customer_type: transaction?.customer_type ?? 'company',
        customer_contact: transaction?.customer_contact ?? '',
        customer_address: transaction?.customer_address ?? '',
        document_number: transaction?.document_number ?? '',
        external_order_number: transaction?.external_order_number ?? '',
        external_reference_url: transaction?.external_reference_url ?? '',
        notes: transaction?.notes ?? '',
        payment_term_days: transaction?.payment_term_days?.toString() ?? '0',
        due_date: transaction?.due_date ?? '',
        transaction_discount: transaction?.transaction_discount?.toString() ?? '0',
        extra_charges: transaction?.extra_charges?.toString() ?? '0',
        items: transaction?.items ?? [emptyItem()],
        tax_components: transaction?.tax_components ?? [],
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (transaction) {
            put(route('admin.sales.update', transaction.id));
        } else {
            post(route('admin.sales.store'));
        }
    };

    const setItem = (index: number, field: keyof ItemData, value: string) => {
        const items = [...data.items];
        items[index] = { ...items[index], [field]: value };
        if (field === 'product_id') {
            const product = products.find((candidate) => candidate.id.toString() === value);
            if (product) {
                items[index] = {
                    ...items[index],
                    product_name: product.name,
                    brand: product.brand ?? '',
                    model: product.model ?? '',
                    unit_price: product.catalog_price?.toString() ?? items[index].unit_price,
                };
            } else {
                items[index].product_name = '';
                items[index].brand = '';
                items[index].model = '';
            }
        }
        setData('items', items);
    };

    const setTax = (index: number, field: keyof TaxData, value: string) => {
        const taxComponents = [...data.tax_components];
        taxComponents[index] = { ...taxComponents[index], [field]: value };
        setData('tax_components', taxComponents);
    };

    const estimatedTotal = data.items.reduce((sum, item) => {
        const line = Math.round((Number(item.quantity) || 0) * (Number(item.unit_price) || 0));
        return sum + line - (Number(item.line_discount) || 0);
    }, 0)
        - (Number(data.transaction_discount) || 0)
        + (Number(data.extra_charges) || 0)
        + data.tax_components.reduce((sum, tax) => sum + (Number(tax.amount) || 0), 0);
    const fieldError = (field: string) => Object.entries(errors).find(([key]) => key === field)?.[1];

    return (
        <AdminLayout user={auth.user} title={transaction ? 'Ubah draft transaksi' : 'Transaksi baru'}>
            <FlashMessage flash={flash} />
            <div className="mb-6">
                <Link href={transaction ? route('admin.sales.show', transaction.id) : route('admin.sales.index')} className="text-sm font-medium text-blue-700">
                    ← Kembali ke transaksi
                </Link>
                <h1 className="mt-3 text-2xl font-bold text-slate-900">{transaction ? 'Ubah draft transaksi' : 'Transaksi penjualan baru'}</h1>
                <p className="mt-1 text-sm text-slate-500">Pencatatan manual saja. Tidak ada checkout atau sinkronisasi otomatis dengan E-Katalog.</p>
            </div>

            <form onSubmit={submit} className="space-y-6">
                <section className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2 xl:grid-cols-3">
                    <div>
                        <InputLabel htmlFor="order_date" value="Tanggal pemesanan" />
                        <input id="order_date" type="date" required value={data.order_date} onChange={(event) => setData('order_date', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                        <InputError message={errors.order_date} className="mt-1" />
                    </div>
                    <div>
                        <InputLabel htmlFor="invoice_date" value="Tanggal invoice" />
                        <input id="invoice_date" type="date" value={data.invoice_date} onChange={(event) => setData('invoice_date', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                        <InputError message={errors.invoice_date} className="mt-1" />
                    </div>
                    <div>
                        <InputLabel htmlFor="channel" value="Kanal transaksi" />
                        <select id="channel" value={data.channel} onChange={(event) => setData('channel', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300">
                            <option value="manual">MANUAL</option>
                            <option value="ekatalog">E-KATALOG (dicatat staf)</option>
                        </select>
                        <InputError message={errors.channel} className="mt-1" />
                    </div>
                    <div>
                        <InputLabel htmlFor="customer_name" value="Nama pelanggan" />
                        <input id="customer_name" required maxLength={255} value={data.customer_name} onChange={(event) => setData('customer_name', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                        <InputError message={errors.customer_name} className="mt-1" />
                    </div>
                    <div>
                        <InputLabel htmlFor="customer_type" value="Jenis pelanggan" />
                        <select id="customer_type" value={data.customer_type} onChange={(event) => setData('customer_type', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300">
                            <option value="individual">Individu</option>
                            <option value="company">Perusahaan</option>
                            <option value="institution">Instansi</option>
                        </select>
                    </div>
                    <div>
                        <InputLabel htmlFor="customer_contact" value="Kontak pelanggan" />
                        <input id="customer_contact" value={data.customer_contact} onChange={(event) => setData('customer_contact', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                    </div>
                    <div className="md:col-span-2 xl:col-span-3">
                        <InputLabel htmlFor="customer_address" value="Alamat pelanggan" />
                        <textarea id="customer_address" rows={2} value={data.customer_address} onChange={(event) => setData('customer_address', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                    </div>
                    <div>
                        <InputLabel htmlFor="document_number" value="Nomor dokumen internal" />
                        <input id="document_number" value={data.document_number} onChange={(event) => setData('document_number', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                    </div>
                    <div>
                        <InputLabel htmlFor="external_order_number" value="Nomor pesanan E-Katalog (referensi)" />
                        <input id="external_order_number" value={data.external_order_number} onChange={(event) => setData('external_order_number', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                    </div>
                    <div>
                        <InputLabel htmlFor="external_reference_url" value="Tautan referensi eksternal" />
                        <input id="external_reference_url" type="url" value={data.external_reference_url} onChange={(event) => setData('external_reference_url', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                        <InputError message={errors.external_reference_url} className="mt-1" />
                    </div>
                    <div>
                        <InputLabel htmlFor="payment_term_days" value="Termin pembayaran (hari)" />
                        <input id="payment_term_days" type="number" min="0" max="3650" value={data.payment_term_days} onChange={(event) => setData('payment_term_days', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                    </div>
                    <div>
                        <InputLabel htmlFor="due_date" value="Tanggal jatuh tempo (opsional)" />
                        <input id="due_date" type="date" value={data.due_date} onChange={(event) => setData('due_date', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                        <InputError message={errors.due_date} className="mt-1" />
                    </div>
                </section>

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
                        <div>
                            <h2 className="font-semibold text-slate-900">Item transaksi</h2>
                            <p className="mt-1 text-xs text-slate-500">Nama dan harga disimpan sebagai snapshot. Harga katalog bukan HPP.</p>
                        </div>
                        <button type="button" onClick={() => setData('items', [...data.items, emptyItem()])} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium">Tambah item</button>
                    </div>
                    <div className="space-y-5 p-5">
                        {data.items.map((item, index) => (
                            <div key={index} className="rounded-lg border border-slate-200 p-4">
                                <div className="mb-4 flex items-center justify-between">
                                    <h3 className="font-medium">Item {index + 1}</h3>
                                    {data.items.length > 1 && <button type="button" onClick={() => setData('items', data.items.filter((_, itemIndex) => itemIndex !== index))} className="text-sm text-red-600">Hapus item</button>}
                                </div>
                                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                                    <div className="xl:col-span-2">
                                        <label className="text-sm font-medium text-slate-700">Produk katalog (opsional)</label>
                                        <select value={item.product_id} onChange={(event) => setItem(index, 'product_id', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300">
                                            <option value="">Item bebas - admin</option>
                                            {products.map((product) => <option key={product.id} value={product.id}>{product.name} {[product.brand, product.model].filter(Boolean).join(' / ')}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700">SKU</label>
                                        <input value={item.sku} onChange={(event) => setItem(index, 'sku', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700">Nama item bebas</label>
                                        <input value={item.product_name} onChange={(event) => setItem(index, 'product_name', event.target.value)} required={!item.product_id} maxLength={255} className="mt-1 block w-full rounded-lg border-slate-300" />
                                        <InputError message={fieldError(`items.${index}.product_name`)} className="mt-1" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700">Merek snapshot</label>
                                        <input value={item.brand} onChange={(event) => setItem(index, 'brand', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700">Model snapshot</label>
                                        <input value={item.model} onChange={(event) => setItem(index, 'model', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700">Kuantitas</label>
                                        <input type="number" min="0.001" max="100000" step="0.001" required value={item.quantity} onChange={(event) => setItem(index, 'quantity', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                                        <InputError message={fieldError(`items.${index}.quantity`)} className="mt-1" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700">Unit</label>
                                        <input required value={item.unit} onChange={(event) => setItem(index, 'unit', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700">Harga jual satuan (IDR)</label>
                                        <input type="number" min="1" step="1" required value={item.unit_price} onChange={(event) => setItem(index, 'unit_price', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700">Diskon item (IDR)</label>
                                        <input type="number" min="0" step="1" required value={item.line_discount} onChange={(event) => setItem(index, 'line_discount', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700">HPP satuan (IDR, opsional)</label>
                                        <input type="number" min="0" step="1" value={item.cost_unit_price} onChange={(event) => setItem(index, 'cost_unit_price', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                                    </div>
                                </div>
                            </div>
                        ))}
                        <InputError message={errors.items} />
                    </div>
                </section>

                <section className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2">
                    <div>
                        <h2 className="mb-3 font-semibold text-slate-900">Diskon dan biaya</h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <InputLabel htmlFor="transaction_discount" value="Diskon transaksi (IDR)" />
                                <input id="transaction_discount" type="number" min="0" step="1" required value={data.transaction_discount} onChange={(event) => setData('transaction_discount', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                                <InputError message={errors.transaction_discount} className="mt-1" />
                            </div>
                            <div>
                                <InputLabel htmlFor="extra_charges" value="Biaya tambahan (IDR)" />
                                <input id="extra_charges" type="number" min="0" step="1" required value={data.extra_charges} onChange={(event) => setData('extra_charges', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                                <InputError message={errors.extra_charges} className="mt-1" />
                            </div>
                        </div>
                    </div>
                    <div>
                        <div className="mb-3 flex items-center justify-between gap-3">
                            <div>
                                <h2 className="font-semibold text-slate-900">Pajak manual</h2>
                                <p className="mt-1 text-xs text-slate-500">Tarif dan nilai pajak diinput staf; sistem tidak menentukan tarif.</p>
                            </div>
                            <button type="button" onClick={() => setData('tax_components', [...data.tax_components, emptyTax()])} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">Tambah pajak</button>
                        </div>
                        {data.tax_components.map((tax, index) => (
                            <div key={index} className="mb-3 grid gap-2 sm:grid-cols-[1fr_120px_140px_auto]">
                                <input aria-label="Nama komponen pajak" placeholder="Nama komponen" value={tax.name} onChange={(event) => setTax(index, 'name', event.target.value)} className="rounded-lg border-slate-300" />
                                <input aria-label="Tarif persen (opsional)" type="number" min="0" max="100" step="0.01" placeholder="Tarif %" value={tax.rate_percent} onChange={(event) => setTax(index, 'rate_percent', event.target.value)} className="rounded-lg border-slate-300" />
                                <input aria-label="Nilai pajak IDR" type="number" min="0" step="1" required value={tax.amount} onChange={(event) => setTax(index, 'amount', event.target.value)} className="rounded-lg border-slate-300" />
                                <button type="button" onClick={() => setData('tax_components', data.tax_components.filter((_, taxIndex) => taxIndex !== index))} className="px-2 text-sm text-red-600">Hapus</button>
                            </div>
                        ))}
                        <InputError message={errors.tax_components} />
                    </div>
                    <div className="md:col-span-2">
                        <InputLabel htmlFor="notes" value="Keterangan" />
                        <textarea id="notes" rows={3} value={data.notes} onChange={(event) => setData('notes', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" />
                    </div>
                </section>

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-100 bg-blue-50 p-5">
                    <div>
                        <p className="text-sm text-blue-900">Perkiraan total form</p>
                        <p className="text-2xl font-bold text-blue-950">{money(estimatedTotal)}</p>
                        <p className="mt-1 text-xs text-blue-800">Nilai final selalu dihitung ulang dan divalidasi di server saat disimpan.</p>
                    </div>
                    <div className="flex gap-3">
                        <Link href={transaction ? route('admin.sales.show', transaction.id) : route('admin.sales.index')} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium">Batal</Link>
                        <button type="submit" disabled={processing} className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                            {processing ? 'Menyimpan...' : 'Simpan draft'}
                        </button>
                    </div>
                </div>
            </form>
        </AdminLayout>
    );
}
