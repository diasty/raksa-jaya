import AdminLayout from '@/Components/Admin/AdminLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import { PageProps } from '@/types';
import { Link, useForm } from '@inertiajs/react';
import { FormEvent, ChangeEvent } from 'react';

type CategoryFormProps = PageProps<{
    category: null | {
        id: number;
        name: string;
        description: string | null;
        is_active: boolean;
        image_url: string | null;
    };
}>;

export default function Form({ auth, category }: CategoryFormProps) {
    const { data, setData, post, processing, errors, transform } = useForm({
        name: category?.name ?? '',
        description: category?.description ?? '',
        is_active: category?.is_active ?? true,
        image: null as File | null,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (category) {
            transform((formData) => ({ ...formData, _method: 'put' }));
        }
        post(category ? route('admin.categories.update', category.id) : route('admin.categories.store'), {
            forceFormData: true,
        });
    };

    const setImage = (event: ChangeEvent<HTMLInputElement>) => {
        setData('image', event.target.files?.[0] ?? null);
    };

    return (
        <AdminLayout user={auth.user} title={category ? 'Ubah kategori' : 'Tambah kategori'}>
            <div className="mb-6">
                <Link href={route('admin.categories.index')} className="text-sm font-medium text-blue-700">← Kembali ke kategori</Link>
                <h1 className="mt-3 text-2xl font-bold text-slate-900">{category ? 'Ubah kategori' : 'Tambah kategori'}</h1>
            </div>
            <form onSubmit={submit} className="max-w-3xl space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div>
                    <InputLabel htmlFor="name" value="Nama kategori" />
                    <input id="name" value={data.name} onChange={(event) => setData('name', event.target.value)} required maxLength={255} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                    <InputError message={errors.name} className="mt-1" />
                </div>
                <div>
                    <InputLabel htmlFor="description" value="Deskripsi" />
                    <textarea id="description" value={data.description} onChange={(event) => setData('description', event.target.value)} rows={4} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                    <InputError message={errors.description} className="mt-1" />
                </div>
                <div>
                    <InputLabel htmlFor="image" value="Gambar kategori (maks. 5 MB)" />
                    {category?.image_url && <img src={category.image_url} alt="Gambar kategori saat ini" className="my-3 h-24 w-24 rounded-lg object-cover" />}
                    <input id="image" type="file" accept="image/*" onChange={setImage} className="mt-2 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-medium file:text-blue-700" />
                    <InputError message={errors.image} className="mt-1" />
                </div>
                <label className="flex items-center gap-3 text-sm text-slate-700">
                    <input type="checkbox" checked={data.is_active} onChange={(event) => setData('is_active', event.target.checked)} className="rounded border-slate-300 text-blue-700 focus:ring-blue-500" />
                    Kategori aktif
                </label>
                <div className="flex gap-3 border-t border-slate-100 pt-5">
                    <button disabled={processing} className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
                        {processing ? 'Menyimpan...' : 'Simpan'}
                    </button>
                    <Link href={route('admin.categories.index')} className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700">Batal</Link>
                </div>
            </form>
        </AdminLayout>
    );
}
