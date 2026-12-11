import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import { PageProps } from '@/types';
import { Link, router, useForm } from '@inertiajs/react';
import { ChangeEvent, FormEvent, useState } from 'react';

type CompanyProfileImageProps = PageProps<{
    imageUrl: string;
    hasCustomImage: boolean;
}>;

export default function Image({ auth, flash, imageUrl, hasCustomImage }: CompanyProfileImageProps) {
    const { data, setData, post, processing, errors, transform } = useForm({
        image: null as File | null,
    });
    const [removing, setRemoving] = useState(false);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        transform((formData) => ({ ...formData, _method: 'put' }));
        post(route('admin.company-profile.image.update'), { forceFormData: true });
    };

    const removeImage = () => {
        if (!window.confirm('Hapus foto saat ini dan gunakan gambar bawaan?')) {
            return;
        }

        setRemoving(true);
        router.delete(route('admin.company-profile.image.destroy'), {
            onFinish: () => setRemoving(false),
        });
    };

    return (
        <AdminLayout user={auth.user} title="Foto profil perusahaan">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-900">Foto profil perusahaan</h1>
                <p className="mt-2 text-sm text-slate-600">
                    Foto ini ditampilkan pada halaman Profil Perusahaan di situs publik.
                </p>
            </div>

            <FlashMessage flash={flash} />

            <div className="max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div>
                    <InputLabel htmlFor="image" value="Foto saat ini" />
                    <img
                        src={imageUrl}
                        alt="Foto profil perusahaan saat ini"
                        className="mt-3 aspect-video w-full rounded-xl border border-slate-200 object-cover"
                    />
                    <p className="mt-2 text-xs text-slate-500">
                        {hasCustomImage ? 'Foto khusus yang diunggah.' : 'Menggunakan foto bawaan perusahaan.'}
                    </p>
                </div>

                <form onSubmit={submit} className="mt-6 border-t border-slate-100 pt-5">
                    <div>
                        <InputLabel htmlFor="new_image" value="Pilih foto pengganti (JPG, PNG, atau WEBP; maks. 5 MB)" />
                        <input
                            id="new_image"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(event: ChangeEvent<HTMLInputElement>) => setData('image', event.target.files?.[0] ?? null)}
                            className="mt-2 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-medium file:text-blue-700"
                        />
                        <InputError message={errors.image} className="mt-1" />
                    </div>
                    <div className="mt-5 flex flex-wrap gap-3">
                        <button
                            type="submit"
                            disabled={processing || !data.image}
                            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {processing ? 'Menyimpan...' : 'Simpan foto'}
                        </button>
                        {hasCustomImage && (
                            <button
                                type="button"
                                disabled={removing}
                                onClick={removeImage}
                                className="rounded-lg border border-rose-200 px-5 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                            >
                                {removing ? 'Menghapus...' : 'Kembali ke foto bawaan'}
                            </button>
                        )}
                        <Link
                            href={route('admin.products.index')}
                            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700"
                        >
                            Batal
                        </Link>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
