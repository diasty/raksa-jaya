import PageIntro from "@/Components/Public/PageIntro";
import PublicLayout from "@/Layouts/PublicLayout";
import { company } from "@/data/company";
import { Head } from "@inertiajs/react";

export default function CompanyProfile() {
    return (
        <PublicLayout>
            <Head title="Profil Perusahaan" />
            <PageIntro title="Profil Perusahaan" description={company.business} />
            <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
                <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm leading-6 text-slate-600">
                    Visi, misi, dan informasi perusahaan yang lebih lengkap disiapkan pada tahap halaman perusahaan.
                </p>
            </section>
        </PublicLayout>
    );
}
