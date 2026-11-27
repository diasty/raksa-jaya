import PageIntro from "@/Components/Public/PageIntro";
import PublicLayout from "@/Layouts/PublicLayout";
import { company, whatsappLink } from "@/data/company";
import { Head } from "@inertiajs/react";

export default function Contact() {
    return (
        <PublicLayout>
            <Head title="Kontak" />
            <PageIntro
                title="Kontak"
                description={`Hubungi ${company.contactName} untuk pertanyaan mengenai produk CV. Raksa Jaya Perdana.`}
            />
            <section className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
                <article className="rounded-2xl bg-white p-6 shadow-sm">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-brand">Alamat</h2>
                    <address className="mt-3 text-sm not-italic leading-6 text-slate-700">
                        {company.address.map((line) => (
                            <span key={line} className="block">
                                {line}
                            </span>
                        ))}
                    </address>
                </article>
                <article className="rounded-2xl bg-white p-6 shadow-sm">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-brand">Email</h2>
                    <a className="mt-3 inline-block text-sm text-navy underline-offset-4 hover:underline" href={`mailto:${company.email}`}>
                        {company.email}
                    </a>
                </article>
                <article className="rounded-2xl bg-white p-6 shadow-sm">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-brand">WhatsApp</h2>
                    <p className="mt-3 text-sm text-slate-700">{company.contactName}</p>
                    <a
                        href={whatsappLink()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex text-sm font-semibold text-navy underline-offset-4 hover:underline"
                    >
                        {company.whatsappDisplay}
                    </a>
                </article>
            </section>
        </PublicLayout>
    );
}
