import AdminLayout from '@/Components/Admin/AdminLayout';
import { PageProps } from '@/types';
import { Link } from '@inertiajs/react';

type Spesifikasi = { label: string; value: string }[] | string | null;

type DetailProps = PageProps<{
    barang: {
        jenis_barang: 'katalog' | 'khusus';
        nama_barang: string;
        spesifikasi_barang: Spesifikasi;
    };
    sumberPembelian: {
        id: number;
        jumlah: number;
        harga_beli: string;
        sisa_stok: number;
        pembelian: {
            nomor_pembelian: string;
            tanggal_pembelian: string;
            pemasok: { nama_pemasok: string };
        };
    }[];
}>;

const rupiah = (nilai: string | number) => new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(nilai));

function teksSpesifikasi(spesifikasi: Spesifikasi): string {
    if (Array.isArray(spesifikasi)) return spesifikasi.map((item) => `${item.label}: ${item.value}`).join(' · ') || '—';
    return spesifikasi || '—';
}

export default function Detail({ auth, barang, sumberPembelian }: DetailProps) {
    const totalStok = sumberPembelian.reduce((total, sumber) => total + sumber.sisa_stok, 0);

    return (
        <AdminLayout user={auth.user} title="Rincian sumber persediaan">
            <div className="mb-6">
                <Link href={route('admin.persediaan.index')} className="text-sm font-medium text-blue-700">← Kembali ke persediaan</Link>
                <h1 className="mt-3 text-2xl font-bold text-slate-900">{barang.nama_barang}</h1>
                <p className="mt-1 text-sm text-slate-500">{barang.jenis_barang === 'katalog' ? 'Katalog' : 'Khusus'} · {teksSpesifikasi(barang.spesifikasi_barang)}</p>
            </div>
            <div className="mb-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-medium text-slate-500">Total stok tersedia</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{totalStok.toLocaleString('id-ID')} unit</p>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-5 py-3">Nomor pembelian</th>
                                <th className="px-5 py-3">Tanggal</th>
                                <th className="px-5 py-3">Pemasok</th>
                                <th className="px-5 py-3 text-right">Harga beli satuan</th>
                                <th className="px-5 py-3 text-right">Jumlah awal</th>
                                <th className="px-5 py-3 text-right">Sisa stok tersedia</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {sumberPembelian.map((sumber) => (
                                <tr key={sumber.id}>
                                    <td className="px-5 py-4 font-semibold text-slate-800">{sumber.pembelian.nomor_pembelian}</td>
                                    <td className="px-5 py-4 text-slate-600">{sumber.pembelian.tanggal_pembelian.split('T')[0]}</td>
                                    <td className="px-5 py-4 text-slate-600">{sumber.pembelian.pemasok?.nama_pemasok ?? '—'}</td>
                                    <td className="px-5 py-4 text-right">{rupiah(sumber.harga_beli)}</td>
                                    <td className="px-5 py-4 text-right">{sumber.jumlah.toLocaleString('id-ID')}</td>
                                    <td className="px-5 py-4 text-right font-semibold">{sumber.sisa_stok.toLocaleString('id-ID')}</td>
                                </tr>
                            ))}
                            {sumberPembelian.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">Tidak ada sumber pembelian.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>
        </AdminLayout>
    );
}
