import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import { PageProps } from '@/types';
import { Link } from '@inertiajs/react';
import { ArrowLeft, CalendarDays, FileText, UserRound } from 'lucide-react';

type Spesifikasi = { label: string; value: string }[] | string | null;
type SumberPenjualan = {
    id: number;
    jumlah_diambil: number;
    harga_beli_satuan: string;
    subtotal_hpp: string;
    detail_pembelian: {
        harga_beli: string;
        pembelian: {
            nomor_pembelian: string;
            tanggal_pembelian: string;
            pemasok: { nama_pemasok: string } | null;
        };
    };
};
type DetailPenjualan = {
    id: number;
    jenis_barang: 'katalog' | 'khusus';
    nama_barang: string | null;
    spesifikasi_barang: string | null;
    jumlah: number;
    harga_jual: string;
    subtotal: string;
    produk: { name: string; specifications: Spesifikasi } | null;
    sumber_penjualan: SumberPenjualan[];
};
type Penjualan = {
    id: number;
    nomor_penjualan: string;
    tanggal_penjualan: string;
    total_penjualan: string;
    dpp: string;
    ppn: string;
    pph_final: string;
    tarif_ppn: string | null;
    tarif_pph: string | null;
    total_hpp: string;
    keuntungan: string;
    keterangan: string | null;
    pengguna: { name: string } | null;
    detail_penjualan: DetailPenjualan[];
};
type Props = PageProps<{ penjualan: Penjualan }>;

const formatRupiah = (nilai: string | number) => new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(nilai) || 0);

function formatTanggal(nilai: string): string {
    const tanggal = new Date(`${nilai.slice(0, 10)}T00:00:00`);
    return Number.isNaN(tanggal.getTime()) ? nilai : new Intl.DateTimeFormat('id-ID', {
        day: '2-digit', month: 'long', year: 'numeric',
    }).format(tanggal);
}

function formatSpesifikasi(nilai: Spesifikasi): string {
    if (Array.isArray(nilai)) return nilai.map((item) => `${item.label}: ${item.value}`).join(' · ') || '—';
    return nilai || '—';
}

export default function Show({ auth, flash, penjualan }: Props) {
    return (
        <AdminLayout user={auth.user} title={`Detail ${penjualan.nomor_penjualan}`}>
            <FlashMessage flash={flash} />
            <div className="mb-6">
                <Link href={route('admin.penjualan.index')} className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-900"><ArrowLeft size={16} /> Kembali ke penjualan</Link>
                <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-sm font-semibold text-blue-700">Detail transaksi</p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900">{penjualan.nomor_penjualan}</h1>
                        <p className="mt-1 text-sm text-slate-500">Rincian barang dan sumber HPP transaksi.</p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">Lunas · diterima penuh</span>
                </div>
            </div>

            <section className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3 sm:p-6">
                <Info icon={<FileText size={17} />} label="Nomor penjualan" nilai={penjualan.nomor_penjualan} />
                <Info icon={<CalendarDays size={17} />} label="Tanggal penjualan" nilai={formatTanggal(penjualan.tanggal_penjualan)} />
                <Info icon={<UserRound size={17} />} label="Dicatat oleh" nilai={penjualan.pengguna?.name ?? '—'} />
                {penjualan.keterangan && <div className="sm:col-span-3"><Info icon={<FileText size={17} />} label="Keterangan" nilai={penjualan.keterangan} /></div>}
            </section>

            <section className="mb-6 space-y-4">
                <div><h2 className="text-lg font-semibold text-slate-900">Barang terjual</h2><p className="mt-1 text-sm text-slate-500">Harga beli dan HPP dirinci mengikuti setiap sumber pembelian.</p></div>
                {penjualan.detail_penjualan.map((detail, index) => {
                    const namaBarang = detail.jenis_barang === 'katalog' ? detail.produk?.name : detail.nama_barang;
                    const spesifikasi = detail.jenis_barang === 'katalog' ? (detail.produk?.specifications ?? null) : detail.spesifikasi_barang;

                    return (
                        <article key={detail.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Barang {index + 1} · {detail.jenis_barang === 'katalog' ? 'Katalog' : 'Khusus'}</p>
                                    <h3 className="mt-1 text-lg font-semibold text-slate-900">{namaBarang || 'Barang tidak tersedia'}</h3>
                                    <p className="mt-1 text-sm text-slate-500">{formatSpesifikasi(spesifikasi)}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-slate-500">Subtotal jual</p>
                                    <p className="mt-1 font-bold text-slate-900">{formatRupiah(detail.subtotal)}</p>
                                </div>
                            </div>
                            <div className="grid gap-3 px-5 py-4 sm:grid-cols-3 sm:px-6">
                                <Nilai label="Jumlah" nilai={`${detail.jumlah.toLocaleString('id-ID')} unit`} />
                                <Nilai label="Harga jual satuan (termasuk PPN)" nilai={formatRupiah(detail.harga_jual)} />
                                <Nilai label="HPP barang" nilai={formatRupiah(detail.sumber_penjualan.reduce((total, sumber) => total + Number(sumber.subtotal_hpp), 0))} />
                            </div>
                            <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
                                <h4 className="mb-3 text-sm font-semibold text-slate-800">Sumber pembelian</h4>
                                <div className="space-y-3">
                                    {detail.sumber_penjualan.map((sumber) => (
                                        <div key={sumber.id} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
                                            <Nilai label="Nomor pembelian" nilai={sumber.detail_pembelian.pembelian.nomor_pembelian} />
                                            <Nilai label="Pemasok" nilai={sumber.detail_pembelian.pembelian.pemasok?.nama_pemasok ?? '—'} />
                                            <Nilai label="Harga beli aktual" nilai={`${formatRupiah(sumber.harga_beli_satuan)} / unit`} />
                                            <Nilai label="Alokasi · subtotal HPP" nilai={`${sumber.jumlah_diambil.toLocaleString('id-ID')} unit · ${formatRupiah(sumber.subtotal_hpp)}`} />
                                        </div>
                                    ))}
                                    {detail.sumber_penjualan.length === 0 && <p className="rounded-lg bg-white p-4 text-sm text-slate-500">Rincian sumber tidak tersedia.</p>}
                                </div>
                            </div>
                        </article>
                    );
                })}
                {penjualan.detail_penjualan.length === 0 && <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">Transaksi ini belum memiliki detail barang.</div>}
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4 sm:px-6"><h2 className="font-semibold text-slate-900">Ringkasan transaksi</h2><p className="mt-1 text-sm text-slate-500">Tarif snapshot berikut adalah tarif yang disimpan pada saat transaksi.</p></div>
                <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
                    <NilaiRingkasan label="Total penjualan termasuk PPN" nilai={penjualan.total_penjualan} kuat />
                    <NilaiRingkasan label="DPP" nilai={penjualan.dpp} />
                    <NilaiRingkasan label={`PPN · tarif ${penjualan.tarif_ppn === null ? 'tidak tersedia' : `${penjualan.tarif_ppn}%`}`} nilai={penjualan.ppn} />
                    <NilaiRingkasan label="Total HPP" nilai={penjualan.total_hpp} />
                    <NilaiRingkasan label={`PPh Final · tarif ${penjualan.tarif_pph === null ? 'tidak tersedia' : `${penjualan.tarif_pph}%`}`} nilai={penjualan.pph_final} />
                    <NilaiRingkasan label="Keuntungan" nilai={penjualan.keuntungan} kuat />
                </div>
            </section>
        </AdminLayout>
    );
}

function Info({ icon, label, nilai }: { icon: React.ReactNode; label: string; nilai: string }) {
    return <div className="flex gap-3"><span className="mt-0.5 text-blue-700">{icon}</span><div><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{nilai}</p></div></div>;
}

function Nilai({ label, nilai }: { label: string; nilai: string }) {
    return <div><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{nilai}</p></div>;
}

function NilaiRingkasan({ label, nilai, kuat = false }: { label: string; nilai: string; kuat?: boolean }) {
    return <div className={`rounded-lg p-4 ${kuat ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-700'}`}><p className={`text-xs font-medium ${kuat ? 'text-slate-300' : 'text-slate-500'}`}>{label}</p><p className={`mt-2 text-lg font-bold ${kuat ? 'text-white' : 'text-slate-900'}`}>{formatRupiah(nilai)}</p></div>;
}
