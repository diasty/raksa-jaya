import PublicLayout from "@/Layouts/PublicLayout";
import { whatsappLink } from "@/data/company";
import { Head } from "@inertiajs/react";
import {
    ArrowRight,
    ArrowUpRight,
    BadgeCheck,
    Briefcase,
    Building2,
    Cable,
    Code2,
    Headphones,
    Lightbulb,
    LucideIcon,
    Monitor,
    Network,
    PlugZap,
    Quote,
    ShieldCheck,
    ShoppingBag,
    Sparkles,
    Wrench,
    Zap,
} from "lucide-react";
import { PropsWithChildren, useEffect, useRef, useState } from "react";

const reasons: { icon: LucideIcon; title: string; description: string }[] = [
    {
        icon: ShieldCheck,
        title: "Akuntabel dan kredibel",
        description: "Support system yang akuntabel dan kredibel.",
    },
    {
        icon: Headphones,
        title: "Berorientasi pada pelanggan",
        description: "Berorientasi pada kebutuhan dan harapan pelanggan.",
    },
    {
        icon: BadgeCheck,
        title: "Tenaga ahli dan terampil",
        description: "Tenaga ahli dan terampil di setiap bidang.",
    },
    {
        icon: Lightbulb,
        title: "Rekomendasi dan solusi",
        description: "Memberikan rekomendasi dan solusi terbaik.",
    },
    {
        icon: Network,
        title: "Konsultasi lintas bidang",
        description: "Konsultasi teknologi informasi, komunikasi, data, dan kelistrikan.",
    },
];

const services: { icon: LucideIcon; title: string; description: string }[] = [
    {
        icon: ShoppingBag,
        title: "Pengembangan aplikasi perdagangan elektronik",
        description: "Pengembangan aplikasi untuk aktivitas perdagangan elektronik.",
    },
    {
        icon: Wrench,
        title: "Reparasi peralatan komunikasi",
        description: "Perbaikan peralatan komunikasi sesuai kebutuhan.",
    },
    {
        icon: Briefcase,
        title: "Perdagangan eceran berbasis jasa atau kontrak",
        description: "Perdagangan eceran dengan dukungan jasa atau kontrak.",
    },
    {
        icon: PlugZap,
        title: "Aktivitas penunjang tenaga listrik",
        description: "Aktivitas penunjang pada bidang ketenagalistrikan.",
    },
    {
        icon: Network,
        title: "Perdagangan besar berbagai macam barang",
        description: "Perdagangan besar untuk berbagai macam barang.",
    },
    {
        icon: Briefcase,
        title: "Perdagangan besar berbasis jasa atau kontrak",
        description: "Perdagangan besar dengan dukungan jasa atau kontrak.",
    },
    {
        icon: Monitor,
        title: "Konsultasi komputer dan manajemen fasilitas komputer",
        description: "Konsultasi komputer dan pengelolaan fasilitas komputer.",
    },
    {
        icon: Cable,
        title: "Reparasi komputer dan perangkat pendukung",
        description: "Reparasi komputer, server, printer, scanner, dan perangkat pendukung lainnya.",
    },
];

const technologies = [
    { logo: "/images/technologies/codeigniter.svg", name: "CodeIgniter" },
    { logo: "/images/technologies/laravel.svg", name: "Laravel" },
    { logo: "/images/technologies/flutter.svg", name: "Flutter" },
    { logo: "/images/technologies/java.svg", name: "Java" },
    { logo: "/images/technologies/bootstrap.svg", name: "Bootstrap" },
    { logo: "/images/technologies/mysql.svg", name: "MySQL" },
    { logo: "/images/technologies/postgresql.svg", name: "PostgreSQL" },
];

function Reveal({
    children,
    className = "",
    delay = 0,
}: PropsWithChildren<{ className?: string; delay?: number }>) {
    const element = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const node = element.current;
        if (!node) return;

        if (!("IntersectionObserver" in window)) {
            setVisible(true);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    observer.unobserve(node);
                }
            },
            { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
        );

        observer.observe(node);

        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={element}
            className={`motion-safe:transition-[opacity,transform] motion-safe:duration-700 motion-safe:ease-out motion-reduce:transition-none ${
                visible
                    ? "motion-safe:translate-y-0 motion-safe:opacity-100"
                    : "motion-safe:translate-y-5 motion-safe:opacity-0"
            } ${className}`}
            style={{ transitionDelay: `${delay}ms` }}
        >
            {children}
        </div>
    );
}

export default function CompanyProfile({ imageUrl }: { imageUrl: string }) {
    return (
        <PublicLayout>
            <Head title="Profil Perusahaan">
                <meta
                    name="description"
                    content="Profil CV. Raksa Jaya Perdana: solusi teknologi informasi, pengadaan barang dan jasa, serta kelistrikan."
                />
            </Head>

            <section className="relative isolate overflow-hidden bg-white">
                <div
                    aria-hidden="true"
                    className="absolute -right-36 -top-32 -z-10 h-96 w-96 rounded-full bg-blue-50 blur-3xl"
                />
                <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16 lg:px-8 lg:py-24">
                    <Reveal className="max-w-2xl">
                        <p className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/80 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
                            <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
                            Profil perusahaan
                        </p>
                        <h1 className="mt-6 text-4xl font-semibold leading-[1.12] tracking-tight text-navy sm:text-5xl lg:text-[3.6rem]">
                            CV. Raksa Jaya Perdana
                        </h1>
                        <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
                            Solusi Teknologi Informasi, Pengadaan Barang &amp; Jasa, serta Kelistrikan.
                        </p>
                        <p className="mt-4 max-w-xl text-sm leading-7 text-slate-500 sm:text-base">
                            Mendukung kebutuhan masyarakat melalui layanan teknologi, pengadaan, dan
                            kelistrikan yang berlandaskan integritas.
                        </p>
                        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                            <a
                                href={whatsappLink("Halo, saya ingin berkonsultasi mengenai layanan CV. Raksa Jaya Perdana.")}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-900/10 transition duration-200 hover:-translate-y-0.5 hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy motion-reduce:transform-none"
                            >
                                Hubungi Kami
                                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            </a>
                            <a
                                href="#layanan"
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-navy transition duration-200 hover:border-navy hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                                Jelajahi Layanan
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </a>
                        </div>
                    </Reveal>

                    <Reveal delay={120} className="relative">
                        <div
                            aria-hidden="true"
                            className="absolute -bottom-5 -left-5 -z-10 hidden h-36 w-36 rounded-3xl border border-blue-100 sm:block"
                        />
                        <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-navy/10 sm:rounded-3xl sm:p-3">
                            <img
                                src={imageUrl}
                                alt="Ilustrasi kantor CV. Raksa Jaya Perdana"
                                width="1672"
                                height="941"
                                fetchPriority="high"
                                className="aspect-video w-full rounded-xl object-cover sm:rounded-2xl"
                            />
                            <figcaption className="flex items-center gap-2 px-2 pb-1 pt-3 text-xs text-slate-500 sm:px-3">
                                <Building2 className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                                Ilustrasi kantor CV. Raksa Jaya Perdana
                            </figcaption>
                        </figure>
                    </Reveal>
                </div>
            </section>

            <section id="tentang" className="scroll-mt-24 bg-mist py-16 sm:py-20 lg:py-24">
                <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20 lg:px-8">
                    <Reveal>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
                            Tentang perusahaan
                        </p>
                        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
                            Tumbuh bersama kebutuhan yang terus berkembang.
                        </h2>
                    </Reveal>
                    <Reveal delay={100} className="space-y-5 text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">
                        <p>
                            CV. Raksa Jaya Perdana merupakan perusahaan yang bergerak di bidang
                            teknologi informasi, pengadaan barang dan jasa, serta kelistrikan.
                        </p>
                        <p>
                            Berdiri pada <strong className="font-semibold text-navy">03 Juli 2024</strong>{" "}
                            berdasarkan akta yang dikeluarkan oleh Notaris Lilik Hari Sudaryono, S.H.,
                            M.H., M.Kn., Kabupaten Kediri.
                        </p>
                        <p>
                            Raksa Jaya Perdana hadir untuk memberikan solusi dalam perkembangan
                            teknologi, pengadaan barang dan jasa, serta pendukung kelistrikan bagi
                            berbagai elemen masyarakat.
                        </p>
                    </Reveal>
                </div>
            </section>

            <section className="relative isolate overflow-hidden bg-navy py-16 text-white sm:py-20 lg:py-24">
                <div
                    aria-hidden="true"
                    className="absolute -right-20 top-1/2 -z-10 h-80 w-80 -translate-y-1/2 rounded-full border border-white/10"
                />
                <div
                    aria-hidden="true"
                    className="absolute -right-8 top-1/2 -z-10 h-56 w-56 -translate-y-1/2 rounded-full border border-white/10"
                />
                <Reveal className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
                    <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-blue-200 ring-1 ring-white/15">
                        <Quote className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">
                        Visi kami
                    </p>
                    <h2 className="mx-auto mt-5 max-w-4xl font-serif text-2xl font-medium leading-relaxed tracking-tight text-white sm:text-3xl sm:leading-relaxed lg:text-[2.4rem]">
                        Membawa kebaikan dan manfaat bagi kehidupan masyarakat dengan memegang teguh
                        integritas di bidang kelistrikan dan teknologi informasi, serta memberikan
                        kesempatan kerja bagi SDM potensial di bidang teknologi informasi.
                    </h2>
                    <div className="mx-auto mt-8 h-px w-16 bg-blue-300/70" />
                </Reveal>
            </section>

            <section className="bg-white py-16 sm:py-20 lg:py-24">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Reveal className="max-w-2xl">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
                            Mengapa memilih kami?
                        </p>
                        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
                            Mitra yang memahami kebutuhan Anda.
                        </h2>
                    </Reveal>
                    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {reasons.map(({ icon: Icon, title, description }, index) => (
                            <Reveal key={title} delay={(index % 3) * 70}>
                                <article className="group h-full rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-navy/5 sm:p-6 motion-reduce:transform-none">
                                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                                        <Icon className="h-5 w-5" aria-hidden="true" />
                                    </span>
                                    <h3 className="mt-5 text-base font-semibold text-navy">{title}</h3>
                                    <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
                                </article>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>

            <section id="layanan" className="scroll-mt-24 bg-mist py-16 sm:py-20 lg:py-24">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div className="max-w-2xl">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
                                Aktivitas &amp; layanan
                            </p>
                            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
                                Beragam bidang, satu komitmen untuk membantu.
                            </h2>
                        </div>
                        <p className="max-w-sm text-sm leading-6 text-slate-600">
                            Ruang lingkup aktivitas CV. Raksa Jaya Perdana mencakup bidang berikut.
                        </p>
                    </Reveal>
                    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {services.map(({ icon: Icon, title, description }, index) => (
                            <Reveal key={title} delay={(index % 4) * 60}>
                                <article className="h-full rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-navy/[0.02] transition duration-200 hover:-translate-y-1 hover:shadow-md hover:shadow-navy/5 sm:p-6 motion-reduce:transform-none">
                                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-mist text-navy">
                                        <Icon className="h-5 w-5" aria-hidden="true" />
                                    </span>
                                    <h3 className="mt-5 text-sm font-semibold leading-6 text-navy">{title}</h3>
                                    <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
                                </article>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>

            <section className="bg-white py-16 sm:py-20 lg:py-24">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Reveal className="max-w-2xl">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
                            Kemampuan &amp; keahlian
                        </p>
                        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
                            Keahlian untuk mendukung kebutuhan Anda.
                        </h2>
                    </Reveal>

                    <div className="mt-10 grid gap-5 lg:grid-cols-2">
                        <Reveal>
                            <article className="h-full rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                                <div className="flex items-center gap-3">
                                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                                        <Zap className="h-5 w-5" aria-hidden="true" />
                                    </span>
                                    <div>
                                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                                            Bidang keahlian
                                        </p>
                                        <h3 className="mt-0.5 text-lg font-semibold text-navy">Kelistrikan</h3>
                                    </div>
                                </div>
                                <ul className="mt-6 space-y-3">
                                    {["Maintenance kelistrikan", "Penanganan aktivitas penunjang kelistrikan"].map(
                                        (item) => (
                                            <li key={item} className="flex items-start gap-3 text-sm leading-6 text-slate-600">
                                                <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                                                    <Zap className="h-3 w-3" aria-hidden="true" />
                                                </span>
                                                {item}
                                            </li>
                                        ),
                                    )}
                                </ul>
                            </article>
                        </Reveal>

                        <Reveal delay={80}>
                            <article className="h-full rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                                <div className="flex items-center gap-3">
                                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-brand">
                                        <Code2 className="h-5 w-5" aria-hidden="true" />
                                    </span>
                                    <div>
                                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                                            Bidang keahlian
                                        </p>
                                        <h3 className="mt-0.5 text-lg font-semibold text-navy">Pemrograman</h3>
                                    </div>
                                </div>
                                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                                    {[
                                        "Web Application Development",
                                        "Mobile Application Development",
                                        "Desktop Application Development",
                                        "Database Development",
                                    ].map((item) => (
                                        <li key={item} className="flex items-start gap-3 text-sm leading-6 text-slate-600">
                                            <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-brand">
                                                <Code2 className="h-3 w-3" aria-hidden="true" />
                                            </span>
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </article>
                        </Reveal>
                    </div>

                    <Reveal className="mt-5" delay={120}>
                        <div className="overflow-hidden rounded-2xl bg-navy p-6 text-white sm:p-8">
                            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                                <div className="max-w-xs">
                                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-200">
                                        Technology stack
                                    </p>
                                    <h3 className="mt-2 text-xl font-semibold">Teknologi yang digunakan</h3>
                                </div>
                                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                                    {technologies.map((technology) => (
                                        <li
                                            key={technology.name}
                                            className="flex min-w-0 items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5"
                                            aria-label={technology.name}
                                        >
                                            <img
                                                src={technology.logo}
                                                alt=""
                                                aria-hidden="true"
                                                width="28"
                                                height="28"
                                                className="h-7 w-7 shrink-0 object-contain"
                                            />
                                            <span className="text-xs font-medium leading-4 text-white/90">
                                                {technology.name}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            <section className="px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
                <Reveal className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-gradient-to-br from-navy via-[#193b63] to-brand px-6 py-10 text-white shadow-xl shadow-navy/10 sm:px-10 sm:py-14 lg:px-14">
                    <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                        <div className="max-w-2xl">
                            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-100">
                                <Sparkles className="h-4 w-4" aria-hidden="true" />
                                Mari berdiskusi
                            </p>
                            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                                Siap Menjadi Mitra Solusi Anda.
                            </h2>
                            <p className="mt-4 max-w-xl text-sm leading-7 text-blue-50/90 sm:text-base">
                                Wujudkan kebutuhan teknologi, pengadaan, dan kelistrikan Anda bersama
                                CV. Raksa Jaya Perdana.
                            </p>
                        </div>
                        <a
                            href={whatsappLink("Halo, saya ingin berkonsultasi mengenai kebutuhan teknologi, pengadaan, atau kelistrikan.")}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-navy shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transform-none"
                        >
                            Konsultasi Sekarang
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                    </div>
                </Reveal>
            </section>
        </PublicLayout>
    );
}
