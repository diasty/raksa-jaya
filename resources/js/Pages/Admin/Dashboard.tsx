import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import { PageProps } from '@/types';
import { Link } from '@inertiajs/react';

type DashboardProps = PageProps<{
    stats: { categories: number; products: number; activeProducts: number; productsWithoutEkatalog: number };
    recentProducts: Array<{
        id: number;
        name: string;
        category: { id: number; name: string };
        is_active: boolean;
        created_at: string;
    }>;
}>;

export default function Dashboard({ auth, flash, stats, recentProducts }: DashboardProps) {
    const cards = [
        { label: 'Kategori', value: stats.categories, href: route('admin.categories.index') },
        { label: 'Semua produk', value: stats.products, href: route('admin.products.index') },
        { label: 'Produk aktif', value: stats.activeProducts, href: route('admin.products.index') },
        { label: 'Tanpa tautan E-Katalog', value: stats.productsWithoutEkatalog, href: route('admin.products.index') },
    ];

    return (
        <AdminLayout user={auth.user} title="Dashboard">
            <FlashMessage flash={flash} />
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
                    <p className="mt-1 text-sm text-slate-500">Ringkasan katalog CV. Raksa Jaya Perdana.</p>
                </div>
                <Link href={route('admin.products.create')} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                    Tambah produk
                </Link>
            </div>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => (
                    <Link key={card.label} href={card.href} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-300">
                        <p className="text-sm font-medium text-slate-500">{card.label}</p>
                        <p className="mt-2 text-3xl font-bold text-slate-900">{card.value}</p>
                    </Link>
                ))}
            </section>
            <section className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <h2 className="font-semibold text-slate-900">Produk terbaru</h2>
                    <Link href={route('admin.products.index')} className="text-sm font-medium text-blue-700">Lihat semua</Link>
                </div>
                {recentProducts.length ? (
                    <div className="divide-y divide-slate-100">
                        {recentProducts.map((product) => (
                            <div key={product.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                                <div>
                                    <p className="font-medium text-slate-800">{product.name}</p>
                                    <p className="mt-1 text-sm text-slate-500">{product.category.name}</p>
                                </div>
                                <span className={`rounded-full px-3 py-1 text-xs font-medium ${product.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                                    {product.is_active ? 'Aktif' : 'Nonaktif'}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="px-5 py-8 text-sm text-slate-500">Belum ada produk. Tambahkan produk pertama Anda.</p>
                )}
            </section>
        </AdminLayout>
    );
}
