import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import Pagination from '@/Components/Admin/Pagination';
import { PageProps } from '@/types';
import { Link, router } from '@inertiajs/react';

type Category = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    image_url: string | null;
    is_active: boolean;
    products_count: number;
};

type IndexProps = PageProps<{
    categories: {
        data: Category[];
        links: { url: string | null; label: string; active: boolean }[];
    };
    errors: Record<string, string>;
}>;

export default function Index({ auth, flash, categories, errors }: IndexProps) {
    const removeCategory = (category: Category) => {
        if (window.confirm(`Hapus kategori "${category.name}"?`)) {
            router.delete(route('admin.categories.destroy', category.id));
        }
    };

    return (
        <AdminLayout user={auth.user} title="Kategori">
            <FlashMessage flash={flash} />
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Kategori</h1>
                    <p className="mt-1 text-sm text-slate-500">Kelola kategori pada katalog produk.</p>
                </div>
                <Link href={route('admin.categories.create')} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                    Tambah kategori
                </Link>
            </div>
            {errors.category && <p role="alert" className="mb-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{errors.category}</p>}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3">Kategori</th>
                                <th className="px-5 py-3">Produk</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {categories.data.map((category) => (
                                <tr key={category.id}>
                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-3">
                                            {category.image_url ? (
                                                <img src={category.image_url} alt="" className="h-11 w-11 rounded-lg object-cover" />
                                            ) : (
                                                <div className="h-11 w-11 rounded-lg bg-slate-100" />
                                            )}
                                            <div>
                                                <p className="font-semibold text-slate-800">{category.name}</p>
                                                <p className="mt-1 text-xs text-slate-500">{category.slug}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-5 py-4 text-slate-600">{category.products_count}</td>
                                    <td className="px-5 py-4">
                                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${category.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                                            {category.is_active ? 'Aktif' : 'Nonaktif'}
                                        </span>
                                    </td>
                                    <td className="px-5 py-4 text-right">
                                        <div className="inline-flex gap-3">
                                            <Link href={route('admin.categories.edit', category.id)} className="font-medium text-blue-700 hover:text-blue-900">Ubah</Link>
                                            <button type="button" onClick={() => removeCategory(category)} className="font-medium text-red-600 hover:text-red-800">Hapus</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {categories.data.length === 0 && (
                                <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-500">Belum ada kategori.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="border-t border-slate-100 p-4"><Pagination links={categories.links} /></div>
            </div>
        </AdminLayout>
    );
}
