import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import Pagination from '@/Components/Admin/Pagination';
import { PageProps } from '@/types';
import { Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';

type Product = {
    id: number;
    name: string;
    category: string;
    brand: string | null;
    model: string | null;
    image_url: string | null;
    is_active: boolean;
    is_featured: boolean;
};

type IndexProps = Omit<PageProps<{
    products: {
        data: Product[];
        links: { url: string | null; label: string; active: boolean }[];
        total: number;
    };
    categories: { id: number; name: string }[];
    filters: { q: string; category_id: string; status: string };
}>, 'flash'> & {
    flash?: { success?: string; error?: string };
};

export default function Index({ auth, flash, products, categories, filters }: IndexProps) {
    const [query, setQuery] = useState(filters.q);
    const [categoryId, setCategoryId] = useState(filters.category_id);
    const [status, setStatus] = useState(filters.status);

    const searchProducts = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const params: Record<string, string> = {};
        if (query.trim()) params.q = query.trim();
        if (categoryId) params.category_id = categoryId;
        if (status) params.status = status;

        router.get(route('admin.products.index'), params, {
            preserveScroll: true,
            preserveState: false,
            replace: true,
        });
    };

    const clearFilters = () => {
        setQuery('');
        setCategoryId('');
        setStatus('');
        router.get(route('admin.products.index'), {}, {
            preserveScroll: true,
            preserveState: false,
        });
    };

    const removeProduct = (product: Product) => {
        if (window.confirm(`Hapus produk "${product.name}"?`)) {
            router.delete(route('admin.products.destroy', product.id));
        }
    };

    return (
        <AdminLayout user={auth.user} title="Produk">
            <FlashMessage flash={flash} />
            {flash?.error && (
                <div role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {flash.error}
                </div>
            )}
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Produk</h1>
                    <p className="mt-1 text-sm text-slate-500">Kelola informasi, kategori, dan gambar produk.</p>
                </div>
                <Link href={route('admin.products.create')} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                    Tambah produk
                </Link>
            </div>
            <form onSubmit={searchProducts} className="mb-5 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto_auto] lg:items-end">
                <div>
                    <label htmlFor="product-search" className="mb-1 block text-sm font-medium text-slate-700">Cari produk</label>
                    <input
                        id="product-search"
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Nama, merek, model, kategori..."
                        maxLength={100}
                        className="block w-full rounded-lg border-slate-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                </div>
                <div>
                    <label htmlFor="product-category-filter" className="mb-1 block text-sm font-medium text-slate-700">Kategori</label>
                    <select
                        id="product-category-filter"
                        value={categoryId}
                        onChange={(event) => setCategoryId(event.target.value)}
                        className="block w-full rounded-lg border-slate-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    >
                        <option value="">Semua kategori</option>
                        {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor="product-status-filter" className="mb-1 block text-sm font-medium text-slate-700">Status</label>
                    <select
                        id="product-status-filter"
                        value={status}
                        onChange={(event) => setStatus(event.target.value)}
                        className="block w-full rounded-lg border-slate-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    >
                        <option value="">Semua status</option>
                        <option value="active">Aktif</option>
                        <option value="inactive">Nonaktif</option>
                    </select>
                </div>
                <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Cari</button>
                <button type="button" onClick={clearFilters} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Reset</button>
            </form>
            <p className="mb-3 text-sm text-slate-500">{products.total} produk ditemukan</p>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3">Produk</th>
                                <th className="px-5 py-3">Kategori</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {products.data.map((product) => (
                                <tr key={product.id}>
                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-3">
                                            {product.image_url ? (
                                                <img src={product.image_url} alt="" className="h-12 w-12 rounded-lg object-cover" />
                                            ) : (
                                                <div className="h-12 w-12 rounded-lg bg-slate-100" />
                                            )}
                                            <div>
                                                <p className="font-semibold text-slate-800">{product.name}</p>
                                                <p className="mt-1 text-xs text-slate-500">{[product.brand, product.model].filter(Boolean).join(' · ') || 'Tanpa merek/model'}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-5 py-4 text-slate-600">{product.category}</td>
                                    <td className="px-5 py-4">
                                        <div className="flex flex-wrap gap-1.5">
                                            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${product.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                                                {product.is_active ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                            {product.is_featured && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">Unggulan</span>}
                                        </div>
                                    </td>
                                    <td className="px-5 py-4 text-right">
                                        <div className="inline-flex gap-3">
                                            <Link href={route('admin.products.edit', product.id)} className="font-medium text-blue-700 hover:text-blue-900">Ubah</Link>
                                            <button type="button" onClick={() => removeProduct(product)} className="font-medium text-red-600 hover:text-red-800">Hapus</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {products.data.length === 0 && (
                                <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-500">Belum ada produk.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="border-t border-slate-100 p-4"><Pagination links={products.links} /></div>
            </div>
        </AdminLayout>
    );
}
