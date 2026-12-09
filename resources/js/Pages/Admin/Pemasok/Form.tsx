import AdminLayout from '@/Components/Admin/AdminLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import { PageProps } from '@/types';
import { Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type DataPemasok = {
    id: number;
    nama_pemasok: string;
    alamat: string | null;
    nomor_telepon: string | null;
    email: string | null;
};

type FormProps = PageProps<{
    pemasok: DataPemasok | null;
}>;

export default function Form({ auth, pemasok }: FormProps) {
    const { data, setData, post, put, processing, errors } = useForm({
        nama_pemasok: pemasok?.nama_pemasok ?? '',
        alamat: pemasok?.alamat ?? '',
        nomor_telepon: pemasok?.nomor_telepon ?? '',
        email: pemasok?.email ?? '',
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (pemasok) {
            put(route('admin.pemasok.update', pemasok.id));
        } else {
            post(route('admin.pemasok.store'));
        }
    };

    const judul = pemasok ? 'Ubah pemasok' : 'Tambah pemasok';

    return (
        <AdminLayout user={auth.user} title={judul}>
            <div className="mb-6">
                <Link href={route('admin.pemasok.index')} className="text-sm font-medium text-blue-700">← Kembali ke pemasok</Link>
                <h1 className="mt-3 text-2xl font-bold text-slate-900">{judul}</h1>
                <p className="mt-1 text-sm text-slate-500">Nama wajib diisi. Informasi kontak dan alamat bersifat opsional.</p>
            </div>
            <form onSubmit={submit} className="max-w-3xl space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div>
                    <InputLabel htmlFor="nama_pemasok" value="Nama pemasok" />
                    <input id="nama_pemasok" value={data.nama_pemasok} onChange={(event) => setData('nama_pemasok', event.target.value)} required maxLength={150} autoFocus className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                    <InputError message={errors.nama_pemasok} className="mt-1" />
                </div>
                <div>
                    <InputLabel htmlFor="alamat" value="Alamat (opsional)" />
                    <textarea id="alamat" value={data.alamat} onChange={(event) => setData('alamat', event.target.value)} rows={3} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                    <InputError message={errors.alamat} className="mt-1" />
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                        <InputLabel htmlFor="nomor_telepon" value="Nomor telepon (opsional)" />
                        <input id="nomor_telepon" type="tel" value={data.nomor_telepon} onChange={(event) => setData('nomor_telepon', event.target.value)} maxLength={20} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                        <InputError message={errors.nomor_telepon} className="mt-1" />
                    </div>
                    <div>
                        <InputLabel htmlFor="email" value="Email (opsional)" />
                        <input id="email" type="email" value={data.email} onChange={(event) => setData('email', event.target.value)} maxLength={100} className="mt-1 block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500" />
                        <InputError message={errors.email} className="mt-1" />
                    </div>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                    <Link href={route('admin.pemasok.index')} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700">Batal</Link>
                    <button type="submit" disabled={processing} className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{processing ? 'Menyimpan…' : 'Simpan pemasok'}</button>
                </div>
            </form>
        </AdminLayout>
    );
}
