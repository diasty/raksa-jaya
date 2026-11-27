import AdminLayout from '@/Components/Admin/AdminLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import { PageProps } from '@/types';
import { Link, useForm } from '@inertiajs/react';
import { ChangeEvent, FormEvent } from 'react';

type ProductData = {
    id: number;
    category_id: number;
    name: string;
    brand: string | null;
    model: string | null;
    price: number | null;
    description: string | null;
    ekatalog_url: string | null;
    is_featured: boolean;
    is_active: boolean;
    image_url: string | null;
    specifications: { label: string; value: string }[];
    gallery: { id: number; image_url: string }[];
};

type ProductFormProps = PageProps<{
    product: ProductData | null;
    categories: { id: number; name: string }[];
}>;

export default function Form({ auth, product, categories }: ProductFormProps) {
    const { data, setData, post, processing, errors, transform } = useForm({
        category_id: product?.category_id ?? categories[0]?.id ?? 0,
        name: product?.name ?? '',
        brand: product?.brand ?? '',
        model: product?.model ?? '',
        price: product?.price?.toString() ?? '',
        description: product?.description ?? '',
        ekatalog_url: product?.ekatalog_url ?? '',
        is_featured: product?.is_featured ?? false,
        is_active: product?.is_active ?? true,
        image: null as File | null,
        gallery_images: [] as File[],
        remove_gallery_images: [] as number[],
        specifications: product?.specifications ?? [],
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        transform((formData) => ({
            ...formData,
            specifications: formData.specifications.filter((item) => item.label.trim() !== '' || item.value.trim() !== ''),
            specifications_present: true,
            ...(product ? { _method: 'put' } : {}),
        }));
        post(product ? route('admin.products.update', product.id) : route('admin.products.store'), {
            forceFormData: true,
        });
    };

    const setImage = (event: ChangeEvent<HTMLInputElement>) => {
        setData('image', event.target.files?.[0] ?? null);
    };

    const setGalleryImages = (event: ChangeEvent<HTMLInputElement>) => {
        setData('gallery_images', Array.from(event.target.files ?? []));
    };

    const updateSpecification = (index: number, field: 'label' | 'value', value: string) => {
        const specifications = [...data.specifications];
        specifications[index] = { ...specifications[index], [field]: value };
        setData('specifications', specifications);
    };

    const removeSpecification = (index: number) => {
        setData('specifications', data.specifications.filter((_, itemIndex) => itemIndex !== index));
    };

    const toggleRemoveGalleryImage = (imageId: number, remove: boolean) => {
        setData(
            'remove_gallery_images',
            remove
                ? [...data.remove_gallery_images, imageId]
                : data.remove_gallery_images.filter((id) => id !== imageId),
        );
    };

    const getFieldError = (field: string) => Object.entries(errors).find(([name]) => name === field)?.[1];
    const galleryError = Object.entries(errors).find(
        ([name]) => name === 'gallery_images' || name.startsWith('gallery_images.'),
    )?.[1];

    return (
        <AdminLayout user={auth.user} title={product ? 'Ubah produk' : 'Tambah produk'}>
            <div className="mb-6">
                <Link href={route('admin.products.index')} className="text-sm font-medium text-blue-700">← Kembali ke produk</Link>
                <h1 className="mt-3 text-2xl font-bold text-slate-900">{product ? 'Ubah produk' : 'Tambah produk'}</h1>
            </div>
            {categories.length === 0 ? (
                <div className="max-w-3xl rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                    Tambahkan kategori sebelum membuat produk. <Link href={route('admin.categories.create')} className="font-semibold underline">Buat kategori</Link>
                </div>
            ) : (
                <form onSubmit={submit} className="max-w-3xl space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div>
                        <InputLabel htmlFor="name" value="Nama produk" />
                        <input id="name" value={data.name} onChange={(event) => setData('name', event.target.value)} required maxLength={255} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                        <InputError message={errors.name} className="mt-1" />
                    </div>
                    <div>
                        <InputLabel htmlFor="category_id" value="Kategori" />
                        <select id="category_id" value={data.category_id} onChange={(event) => setData('category_id', Number(event.target.value))} required className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                        </select>
                        <InputError message={errors.category_id} className="mt-1" />
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <InputLabel htmlFor="brand" value="Merek" />
                            <input id="brand" value={data.brand} onChange={(event) => setData('brand', event.target.value)} maxLength={255} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                            <InputError message={errors.brand} className="mt-1" />
                        </div>
                        <div>
                            <InputLabel htmlFor="model" value="Model / tipe" />
                            <input id="model" value={data.model} onChange={(event) => setData('model', event.target.value)} maxLength={255} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                            <InputError message={errors.model} className="mt-1" />
                        </div>
                    </div>
                    <div>
                        <InputLabel htmlFor="price" value="Harga (Rupiah)" />
                        <input
                            id="price"
                            type="number"
                            min="0"
                            step="1"
                            value={data.price}
                            onChange={(event) => setData('price', event.target.value)}
                            placeholder="Contoh: 38000000"
                            className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                        />
                        <InputError message={errors.price} className="mt-1" />
                    </div>
                    <div>
                        <InputLabel htmlFor="description" value="Deskripsi" />
                        <textarea id="description" value={data.description} onChange={(event) => setData('description', event.target.value)} rows={5} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                        <InputError message={errors.description} className="mt-1" />
                    </div>
                    <fieldset>
                        <legend className="text-sm font-medium text-slate-700">Spesifikasi produk</legend>
                        <p className="mt-1 text-xs text-slate-500">Tambahkan nama spesifikasi dan nilainya untuk ditampilkan di halaman detail.</p>
                        <div className="mt-3 space-y-3">
                            {data.specifications.map((specification, index) => (
                                <div key={index} className="grid gap-3 sm:grid-cols-[1fr_1.5fr_auto]">
                                    <div>
                                        <input
                                            aria-label={`Nama spesifikasi ${index + 1}`}
                                            value={specification.label}
                                            onChange={(event) => updateSpecification(index, 'label', event.target.value)}
                                            placeholder="Contoh: Memori"
                                            maxLength={255}
                                            className="block w-full rounded-lg border-slate-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
                                        />
                                        <InputError message={getFieldError(`specifications.${index}.label`)} className="mt-1" />
                                    </div>
                                    <div>
                                        <input
                                            aria-label={`Nilai spesifikasi ${index + 1}`}
                                            value={specification.value}
                                            onChange={(event) => updateSpecification(index, 'value', event.target.value)}
                                            placeholder="Contoh: 16 GB"
                                            maxLength={1000}
                                            className="block w-full rounded-lg border-slate-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
                                        />
                                        <InputError message={getFieldError(`specifications.${index}.value`)} className="mt-1" />
                                    </div>
                                    <button type="button" onClick={() => removeSpecification(index)} className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                                        Hapus
                                    </button>
                                </div>
                            ))}
                        </div>
                        <button
                            type="button"
                            onClick={() => setData('specifications', [...data.specifications, { label: '', value: '' }])}
                            className="mt-3 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            + Tambah spesifikasi
                        </button>
                    </fieldset>
                    <div>
                        <InputLabel htmlFor="ekatalog_url" value="Tautan e-Katalog (opsional)" />
                        <input id="ekatalog_url" type="url" value={data.ekatalog_url} onChange={(event) => setData('ekatalog_url', event.target.value)} maxLength={2048} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                        <InputError message={errors.ekatalog_url} className="mt-1" />
                    </div>
                    <div>
                        <InputLabel htmlFor="image" value="Gambar utama (maks. 5 MB)" />
                        {product?.image_url && <img src={product.image_url} alt="Gambar produk saat ini" className="my-3 h-28 w-28 rounded-lg object-cover" />}
                        <input id="image" type="file" accept="image/*" onChange={setImage} className="mt-2 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-medium file:text-blue-700" />
                        <InputError message={errors.image} className="mt-1" />
                    </div>
                    <div>
                        <InputLabel htmlFor="gallery_images" value="Galeri gambar (maks. 20 gambar, masing-masing 5 MB)" />
                        {product?.gallery.length ? (
                            <div className="my-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                {product.gallery.map((image) => {
                                    const markedForRemoval = data.remove_gallery_images.includes(image.id);

                                    return (
                                        <label key={image.id} className={`cursor-pointer rounded-lg border p-2 ${markedForRemoval ? 'border-red-300 bg-red-50 opacity-60' : 'border-slate-200'}`}>
                                            <img src={image.image_url} alt="Gambar galeri produk" className="aspect-square w-full rounded-md object-cover" />
                                            <span className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                                                <input
                                                    type="checkbox"
                                                    checked={markedForRemoval}
                                                    onChange={(event) => toggleRemoveGalleryImage(image.id, event.target.checked)}
                                                    className="rounded border-slate-300 text-red-600 focus:ring-red-500"
                                                />
                                                Hapus gambar
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        ) : null}
                        <input id="gallery_images" type="file" accept="image/*" multiple onChange={setGalleryImages} className="mt-2 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-medium file:text-blue-700" />
                        {data.gallery_images.length > 0 && <p className="mt-1 text-xs text-slate-500">{data.gallery_images.length} gambar baru dipilih.</p>}
                        <InputError message={galleryError} className="mt-1" />
                    </div>
                    <div className="flex flex-wrap gap-x-6 gap-y-3">
                        <label className="flex items-center gap-3 text-sm text-slate-700">
                            <input type="checkbox" checked={data.is_active} onChange={(event) => setData('is_active', event.target.checked)} className="rounded border-slate-300 text-blue-700 focus:ring-blue-500" />
                            Produk aktif
                        </label>
                        <label className="flex items-center gap-3 text-sm text-slate-700">
                            <input type="checkbox" checked={data.is_featured} onChange={(event) => setData('is_featured', event.target.checked)} className="rounded border-slate-300 text-blue-700 focus:ring-blue-500" />
                            Produk unggulan
                        </label>
                    </div>
                    <div className="flex gap-3 border-t border-slate-100 pt-5">
                        <button disabled={processing} className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
                            {processing ? 'Menyimpan...' : 'Simpan'}
                        </button>
                        <Link href={route('admin.products.index')} className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700">Batal</Link>
                    </div>
                </form>
            )}
        </AdminLayout>
    );
}
