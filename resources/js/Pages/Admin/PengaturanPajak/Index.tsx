import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import { PageProps } from '@/types';
import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Info, Percent } from 'lucide-react';
import { FormEvent } from 'react';

type Props = PageProps<{
    pengaturanPajak: {
        id: number;
        kunci: string;
        tarif_ppn: string;
        tarif_pph: string;
        diubah_oleh: number | null;
        pengubah: { name: string } | null;
        updated_at: string | null;
    };
}>;

export default function Index({ auth, flash, pengaturanPajak }: Props) {
    const pemilik = auth.user.role === 'owner';
    const { data, setData, put, processing, errors } = useForm({
        tarif_ppn: pengaturanPajak.tarif_ppn,
        tarif_pph: pengaturanPajak.tarif_pph,
    });

    const simpan = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (pemilik) put(route('admin.pengaturan-pajak.update'));
    };

    return (
        <AdminLayout user={auth.user} title="Pengaturan Pajak Penjualan">
            <FlashMessage flash={flash} />
            <div className="mb-6">
                <Link href={route('admin.penjualan.index')} className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-900"><ArrowLeft size={16} /> Kembali ke penjualan</Link>
                <div className="mt-4 flex items-start gap-3">
                    <span className="rounded-xl bg-blue-50 p-3 text-blue-700"><Percent size={22} /></span>
                    <div>
                        <p className="text-sm font-semibold text-blue-700">Konfigurasi operasional</p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900">Pengaturan Pajak Penjualan</h1>
                        <p className="mt-1 text-sm text-slate-500">Atur tarif yang digunakan untuk transaksi penjualan baru.</p>
                    </div>
                </div>
            </div>

            <div className="mb-5 flex gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
                <Info size={18} className="mt-0.5 shrink-0" />
                <p>Perubahan tarif hanya berlaku untuk transaksi berikutnya. Transaksi lama tetap menggunakan tarif snapshot yang tersimpan saat transaksi dibuat.</p>
            </div>

            {!pemilik && (
                <div role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    Anda dapat melihat tarif aktif, tetapi hanya Owner yang dapat mengubah pengaturan ini.
                </div>
            )}

            <form onSubmit={simpan} className="max-w-3xl space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                        <InputLabel htmlFor="tarif_ppn" value="Tarif PPN (%)" />
                        <div className="relative mt-1">
                            <input id="tarif_ppn" type="number" min="0" max="100" step="0.0001" required disabled={!pemilik} value={data.tarif_ppn} onChange={(event) => setData('tarif_ppn', event.target.value)} className="block w-full rounded-lg border-slate-300 pr-10 shadow-sm focus:border-blue-500 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-600" />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">%</span>
                        </div>
                        <InputError message={errors.tarif_ppn} className="mt-1" />
                    </div>
                    <div>
                        <InputLabel htmlFor="tarif_pph" value="Tarif PPh Final (%)" />
                        <div className="relative mt-1">
                            <input id="tarif_pph" type="number" min="0" max="100" step="0.0001" required disabled={!pemilik} value={data.tarif_pph} onChange={(event) => setData('tarif_pph', event.target.value)} className="block w-full rounded-lg border-slate-300 pr-10 shadow-sm focus:border-blue-500 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-600" />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">%</span>
                        </div>
                        <InputError message={errors.tarif_pph} className="mt-1" />
                    </div>
                </div>

                <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
                    <p className="font-semibold text-slate-800">Tarif aktif saat ini</p>
                    <p className="mt-1">PPN {pengaturanPajak.tarif_ppn}% · PPh Final {pengaturanPajak.tarif_pph}%</p>
                    {pengaturanPajak.pengubah && <p className="mt-1 text-xs text-slate-500">Perubahan terakhir oleh {pengaturanPajak.pengubah.name}.</p>}
                </div>

                {pemilik && (
                    <div className="flex justify-end border-t border-slate-100 pt-4">
                        <button type="submit" disabled={processing} className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">
                            {processing ? 'Menyimpan…' : 'Simpan Perubahan'}
                        </button>
                    </div>
                )}
            </form>
        </AdminLayout>
    );
}
