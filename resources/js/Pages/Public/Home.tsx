import PublicLayout from "@/Layouts/PublicLayout";
import { company, whatsappLink } from "@/data/company";
import { Head, Link } from "@inertiajs/react";

export default function Home() {
    return (
        <PublicLayout>
            <Head title="Beranda" />
            <section className="bg-white">
                <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[1.4fr_0.8fr] lg:items-center lg:px-8 lg:py-24">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand">{company.name}</p>
                        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-navy sm:text-5xl">{company.heroTitle}</h1>
                        <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">{company.heroSubtitle}</p>
                        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                            <Link
                                href={route("catalog.index")}
                                className="inline-flex items-center justify-center rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
                            >
                                Lihat Katalog
                            </Link>
                            <a
                                href={whatsappLink()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center rounded-lg border border-navy px-5 py-3 text-sm font-semibold text-navy transition hover:bg-navy hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                                Hubungi Marketing
                            </a>
                        </div>
                    </div>
                    <aside className="rounded-2xl bg-navy p-6 text-white shadow-sm sm:p-8">
                        <h2 className="text-lg font-semibold">Bidang usaha</h2>
                        <p className="mt-3 text-sm leading-6 text-slate-200">{company.business}</p>
                    </aside>
                </div>
            </section>
        </PublicLayout>
    );
}
