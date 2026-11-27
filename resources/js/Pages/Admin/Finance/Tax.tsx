import AdminLayout from '@/Components/Admin/AdminLayout';
import FlashMessage from '@/Components/Admin/FlashMessage';
import Pagination from '@/Components/Admin/Pagination';
import { PageProps } from '@/types';
import { router, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';

type Props = PageProps<{
    config: {
        id: number;
        is_pkp: boolean;
        pph_regime: string;
        entity_name: string;
        npwp: string | null;
        effective_from: string;
        effective_to: string | null;
        status: string;
        source_reference: string | null;
    } | null;
    rules: Array<{ id: number; tax_type: string; name: string; dpp_method: string; nominal_rate: string | null; channel: string; effective_from: string; is_active: boolean }>;
    transactions: { data: Array<{ id: number; tax_date: string; tax_type: string; tax_role: string; channel: string; dpp: string; rate: string; amount: string; document_number: string | null; proof_number: string | null; status: string }>; links: { url: string | null; label: string; active: boolean }[] };
    section: string;
    permissions: { manage: boolean; configure: boolean; verify: boolean };
}>;

export default function Tax({ auth, flash, config, rules, transactions, permissions, section }: Props) {
    const configForm = useForm({
        is_pkp: false,
        pph_regime: 'not_verified',
        entity_name: '',
        npwp: '',
        transaction_object_policy: '',
        withholding_identity: '',
        notes: '',
        effective_from: new Date().toISOString().slice(0, 10),
        effective_to: '',
        source_reference: '',
    });
    const ruleForm = useForm({
        tax_type: 'vat_output',
        name: '',
        dpp_method: 'verified_manual',
        nominal_rate: '',
        channel: 'all',
        is_active: true,
        is_automatic: false,
        effective_from: new Date().toISOString().slice(0, 10),
        effective_to: '',
        source_reference: '',
        notes: '',
    });
    const taxForm = useForm({
        idempotency_key: crypto.randomUUID(),
        tax_date: new Date().toISOString().slice(0, 10),
        tax_type: 'vat_output',
        tax_role: 'output',
        channel: 'manual',
        dpp: '',
        rate: '',
        amount: '',
        document_number: '',
        proof_number: '',
        counterparty: '',
        withholding_status: 'belum_ada_bukti',
        sales_transaction_id: '',
        expense_id: '',
        tax_rule_id: '',
        reconciliation_note: '',
    });

    const saveConfig = (event: FormEvent) => {
        event.preventDefault();
        configForm.post(route('admin.finance.tax.config'));
    };
    const saveRule = (event: FormEvent) => {
        event.preventDefault();
        ruleForm.post(route('admin.finance.tax.rule'));
    };
    const saveTax = (event: FormEvent) => {
        event.preventDefault();
        taxForm.post(route('admin.finance.tax.transaction'), {
            onSuccess: () => {
                taxForm.reset();
                taxForm.setData('idempotency_key', crypto.randomUUID());
                taxForm.setData('tax_date', new Date().toISOString().slice(0, 10));
            },
        });
    };

    return (
        <AdminLayout user={auth.user} title="Konfigurasi Pajak">
            <FlashMessage flash={flash} />
            <div className="mb-6"><h1 className="text-2xl font-bold">{section === 'vat' ? 'Rekap PPN' : section === 'pph' ? 'Rekap PPh' : section === 'withholding' ? 'Bukti Potong/Pungut' : section === 'reconciliation' ? 'Rekonsiliasi Pajak' : 'Pengaturan Pajak'}</h1><p className="mt-1 text-sm text-slate-500">Konfigurasi hanya boleh diisi setelah konsultasi akuntan/konsultan pajak. Belum otomatis menjadi ketentuan SPT atau pelaporan DJP.</p></div>
            <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                Sistem tidak menganggap CV otomatis sebagai PPh Final UMKM 0,5%, tidak menghitung PPN otomatis, dan tidak melakukan filing/pembayaran ke DJP.
            </div>
            {config && (
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5">
                    <div><p className="font-semibold">{config.entity_name}</p><p className="mt-1 text-sm text-slate-500">Status: {config.status} · {config.is_pkp ? 'PKP' : 'Non-PKP'} · Rezim PPh: {config.pph_regime} · Efektif {config.effective_from}</p></div>
                    {permissions.verify && config.status === 'draft' && <button onClick={() => {
                        const reason = window.prompt('Alasan/verifikasi konfigurasi berdasarkan dokumen atau konsultasi pajak:');
                        if (reason) router.post(route('admin.finance.tax.config.verify', config.id), { reason });
                    }} className="rounded-lg border border-emerald-300 px-3 py-2 text-sm font-semibold text-emerald-700">Verifikasi konfigurasi</button>}
                </div>
            )}
            {permissions.configure && (
                <div className="mb-6 grid gap-6 xl:grid-cols-2">
                    <form onSubmit={saveConfig} className="rounded-xl border border-slate-200 bg-white p-5">
                        <h2 className="mb-4 font-semibold">Konfigurasi badan usaha</h2>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="text-sm">Status PKP<select value={configForm.data.is_pkp ? '1' : '0'} onChange={(event) => configForm.setData('is_pkp', event.target.value === '1')} className="mt-1 block w-full rounded-lg border-slate-300"><option value="0">Non-PKP</option><option value="1">PKP</option></select></label>
                            <label className="text-sm">Rezim PPh<select value={configForm.data.pph_regime} onChange={(event) => configForm.setData('pph_regime', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="not_verified">Belum diverifikasi</option><option value="pph22">PPh 22</option><option value="pph23">PPh 23</option><option value="pph25">PPh 25</option><option value="pph_final_verified">PPh Final setelah diverifikasi</option><option value="corporate_income_tax">Pajak penghasilan badan</option></select></label>
                            <label className="text-sm">Nama badan usaha<input required value={configForm.data.entity_name} onChange={(event) => configForm.setData('entity_name', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                            <label className="text-sm">NPWP<input value={configForm.data.npwp} onChange={(event) => configForm.setData('npwp', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                            <label className="text-sm">Efektif dari<input required type="date" value={configForm.data.effective_from} onChange={(event) => configForm.setData('effective_from', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                            <label className="text-sm">Efektif sampai<input type="date" value={configForm.data.effective_to} onChange={(event) => configForm.setData('effective_to', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                            <label className="text-sm sm:col-span-2">Objek transaksi / ketentuan<textarea value={configForm.data.transaction_object_policy} onChange={(event) => configForm.setData('transaction_object_policy', event.target.value)} rows={2} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                            <label className="text-sm sm:col-span-2">Identitas pemotong/pemungut<textarea value={configForm.data.withholding_identity} onChange={(event) => configForm.setData('withholding_identity', event.target.value)} rows={2} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                            <label className="text-sm sm:col-span-2">Sumber aturan konsultasi<textarea value={configForm.data.source_reference} onChange={(event) => configForm.setData('source_reference', event.target.value)} rows={2} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                        </div>
                        <button className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Simpan sebagai draft</button>
                    </form>
                    <form onSubmit={saveRule} className="rounded-xl border border-slate-200 bg-white p-5">
                        <h2 className="mb-4 font-semibold">Aturan pajak / tarif</h2>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="text-sm">Jenis<select value={ruleForm.data.tax_type} onChange={(event) => ruleForm.setData('tax_type', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="vat_output">PPN keluaran</option><option value="vat_input">PPN masukan</option><option value="withholding_income_tax">Pemotongan/pemungutan PPh</option><option value="self_assessment_income_tax">PPh disetor sendiri</option><option value="other">Lainnya</option></select></label>
                            <label className="text-sm">Nama aturan<input required value={ruleForm.data.name} onChange={(event) => ruleForm.setData('name', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                            <label className="text-sm">Metode DPP<select value={ruleForm.data.dpp_method} onChange={(event) => ruleForm.setData('dpp_method', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="nominal">Nominal</option><option value="dpp_value">DPP nilai</option><option value="dpp_nilai_lain">DPP nilai lain</option><option value="exempt">Pengecualian</option><option value="verified_manual">Manual setelah diverifikasi</option></select></label>
                            <label className="text-sm">Tarif % (opsional)<input type="number" step="0.000001" min="0" max="100" value={ruleForm.data.nominal_rate} onChange={(event) => ruleForm.setData('nominal_rate', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                            <label className="text-sm">Kanal<select value={ruleForm.data.channel} onChange={(event) => ruleForm.setData('channel', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="all">Semua</option><option value="manual">Manual</option><option value="ekatalog">E-Katalog</option></select></label>
                            <label className="text-sm">Efektif dari<input type="date" required value={ruleForm.data.effective_from} onChange={(event) => ruleForm.setData('effective_from', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                            <label className="text-sm sm:col-span-2">Sumber aturan<textarea value={ruleForm.data.source_reference} onChange={(event) => ruleForm.setData('source_reference', event.target.value)} rows={2} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                            <label className="text-sm sm:col-span-2"><input type="checkbox" checked={ruleForm.data.is_automatic} onChange={(event) => ruleForm.setData('is_automatic', event.target.checked)} /> Hitungan otomatis hanya setelah aturan diverifikasi</label>
                        </div>
                        <button className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Simpan aturan</button>
                    </form>
                </div>
            )}
            {permissions.manage && (
                <form onSubmit={saveTax} className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
                    <h2 className="mb-4 font-semibold">Catat transaksi pajak manual</h2>
                    <div className="grid gap-3 md:grid-cols-3">
                        <label className="text-sm">Tanggal pajak<input type="date" required value={taxForm.data.tax_date} onChange={(event) => taxForm.setData('tax_date', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                        <label className="text-sm">Jenis pajak<select value={taxForm.data.tax_type} onChange={(event) => taxForm.setData('tax_type', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="vat_output">PPN keluaran</option><option value="vat_input">PPN masukan</option><option value="withholding_income_tax">PPh pemotongan/pemungutan</option><option value="self_assessment_income_tax">PPh disetor sendiri</option><option value="other">Lainnya</option></select></label>
                        <label className="text-sm">Peran pajak<select value={taxForm.data.tax_role} onChange={(event) => taxForm.setData('tax_role', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="output">Keluaran</option><option value="input">Masukan</option><option value="withheld_by_other_party">Dipungut pihak lain</option><option value="withheld_by_company">Dipungut perusahaan</option><option value="paid_self">Disetor sendiri</option><option value="credit">Kredit pajak</option><option value="expense">Biaya pajak</option></select></label>
                        <label className="text-sm">Kanal<select value={taxForm.data.channel} onChange={(event) => taxForm.setData('channel', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="manual">Manual</option><option value="ekatalog">E-Katalog</option></select></label>
                        <label className="text-sm">DPP<input type="number" min="0" step="0.000001" required value={taxForm.data.dpp} onChange={(event) => taxForm.setData('dpp', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                        <label className="text-sm">Tarif %<input type="number" min="0" step="0.000001" required value={taxForm.data.rate} onChange={(event) => taxForm.setData('rate', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                        <label className="text-sm">Jumlah pajak<input type="number" min="0" step="0.000001" required value={taxForm.data.amount} onChange={(event) => taxForm.setData('amount', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                        <label className="text-sm">Nomor dokumen<input value={taxForm.data.document_number} onChange={(event) => taxForm.setData('document_number', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                        <label className="text-sm">Nomor bukti pemungutan<input value={taxForm.data.proof_number} onChange={(event) => taxForm.setData('proof_number', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                        <label className="text-sm">Status pemotongan/pemungutan<select value={taxForm.data.withholding_status} onChange={(event) => taxForm.setData('withholding_status', event.target.value)} className="mt-1 block w-full rounded-lg border-slate-300"><option value="belum_ada_bukti">Belum ada bukti</option><option value="dipungut_instansi">Dipungut instansi</option><option value="dipotong_pihak_lain">Dipotong pihak lain</option><option value="dipotong_perusahaan">Dipotong perusahaan</option><option value="disetor_sendiri">Disetor sendiri</option></select></label>
                        <label className="text-sm md:col-span-3">Catatan rekonsiliasi<textarea value={taxForm.data.reconciliation_note} onChange={(event) => taxForm.setData('reconciliation_note', event.target.value)} rows={2} className="mt-1 block w-full rounded-lg border-slate-300" /></label>
                    </div>
                    <button className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Simpan sebagai belum diverifikasi</button>
                </form>
            )}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Aturan tersimpan</h2></div>
                <div className="divide-y">{rules.map((rule) => <div key={rule.id} className="flex flex-wrap justify-between gap-3 px-5 py-4 text-sm"><div><p className="font-medium">{rule.name}</p><p className="text-slate-500">{rule.tax_type} · {rule.dpp_method} · {rule.channel} · aktif {rule.is_active ? 'ya' : 'tidak'}</p></div><span>{rule.nominal_rate ? `${rule.nominal_rate}%` : 'Manual'} · efektif {rule.effective_from}</span></div>)}</div>
            </section>
            <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Transaksi pajak</h2></div>
                <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3 text-left">Tanggal</th><th className="px-4 py-3">Jenis / peran</th><th className="px-4 py-3 text-right">DPP</th><th className="px-4 py-3 text-right">Tarif</th><th className="px-4 py-3 text-right">Jumlah</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Aksi</th></tr></thead><tbody className="divide-y">{transactions.data.map((tax) => <tr key={tax.id}><td className="px-4 py-3">{tax.tax_date}</td><td className="px-4 py-3">{tax.tax_type} · {tax.tax_role}</td><td className="px-4 py-3 text-right">{tax.dpp}</td><td className="px-4 py-3 text-right">{tax.rate}%</td><td className="px-4 py-3 text-right font-semibold">{tax.amount}</td><td className="px-4 py-3">{tax.status}</td><td className="px-4 py-3 text-right">{permissions.verify && tax.status !== 'reconciled' && <button onClick={() => {
                    const status = tax.status === 'pending' ? 'verified' : 'reconciled';
                    const reason = window.prompt(status === 'reconciled' ? 'Catatan rekonsiliasi:' : 'Alasan/verifikasi berdasarkan bukti:');
                    if (status === 'verified' ? reason : true) router.post(route('admin.finance.tax.transaction.verify', tax.id), { status, reason });
                }} className="text-sm font-medium text-blue-700">{tax.status === 'pending' ? 'Verifikasi' : 'Rekonsiliasi'}</button>}</td></tr>)}</tbody></table></div>
                <div className="border-t p-4"><Pagination links={transactions.links} /></div>
            </section>
        </AdminLayout>
    );
}
