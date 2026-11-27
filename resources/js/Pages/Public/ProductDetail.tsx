import PageIntro from "@/Components/Public/PageIntro";
import PublicLayout from "@/Layouts/PublicLayout";
import { company, whatsappLink } from "@/data/company";
import { Head, Link } from "@inertiajs/react";
import { useState } from "react";

type Specification = { label: string; value: string };

type ProductDetailProps = {
    product: {
        id: number;
        name: string;
        slug: string;
        brand: string | null;
        model: string | null;
        price: number | null;
        description: string | null;
        specifications: Specification[];
        ekatalog_url: string | null;
        is_featured: boolean;
        category: { name: string; slug: string };
        gallery: string[];
    };
};

export default function ProductDetail({ product }: ProductDetailProps) {
    const [activeImage, setActiveImage] = useState(0);
    const whatsappMessage = `Halo ${company.contactName}, saya ingin bertanya mengenai produk ${product.name}${product.model ? ` (${product.model})` : ""}.`;

    return (
        <PublicLayout>
            <Head title={product.name} />
            <PageIntro
                title="Detail Produk"
                description="Informasi lengkap mengenai produk dalam katalog CV. Raksa Jaya Perdana."
            />
            <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                <nav aria-label="Breadcrumb" className="mb-6 text-sm text-slate-500">
                    <Link href={route("catalog.index")} className="hover:text-brand">Katalog</Link>
                    <span className="mx-2">/</span>
                    <Link
                        href={`${route("catalog.index")}?category=${encodeURIComponent(product.category.slug)}`}
                        className="hover:text-brand"
                    >
                        {product.category.name}
                    </Link>
                    <span className="mx-2">/</span>
                    <span className="text-slate-800">{product.name}</span>
                </nav>

                <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
                    <div>
                        <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
                            {product.gallery.length > 0 ? (
                                <img src={product.gallery[activeImage]} alt={`${product.name} - gambar ${activeImage + 1}`} className="h-full w-full object-contain p-4" />
                            ) : (
                                <p className="text-sm text-slate-400">Gambar produk belum tersedia</p>
                            )}
                            {product.is_featured && (
                                <span className="absolute left-4 top-4 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Produk unggulan</span>
                            )}
                        </div>
                        {product.gallery.length > 1 && (
                            <div className="mt-3 flex gap-3 overflow-x-auto pb-2" aria-label="Galeri gambar produk">
                                {product.gallery.map((image, index) => (
                                    <button
                                        key={image}
                                        type="button"
                                        onClick={() => setActiveImage(index)}
                                        aria-label={`Tampilkan gambar ${index + 1}`}
                                        aria-pressed={activeImage === index}
                                        className={`h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-white ${
                                            activeImage === index ? "border-brand" : "border-slate-200"
                                        }`}
                                    >
                                        <img src={image} alt="" className="h-full w-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                        <p className="text-sm font-semibold uppercase tracking-wide text-brand">{product.category.name}</p>
                        <h1 className="mt-2 text-3xl font-bold leading-tight text-navy">{product.name}</h1>
                        {(product.brand || product.model) && (
                            <p className="mt-3 text-base text-slate-600">
                                {[product.brand, product.model].filter(Boolean).join(" · ")}
                            </p>
                        )}
                        <p className="mt-4 text-2xl font-bold text-navy">
                            {product.price !== null
                                ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(product.price)
                                : "Hubungi kami untuk informasi harga"}
                        </p>
                        {product.description && <p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-600">{product.description}</p>}

                        <div className="mt-7 flex flex-wrap gap-3">
                            <a
                                href={whatsappLink(whatsappMessage)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
                            >
                                Tanyakan produk via WhatsApp
                            </a>
                            {product.ekatalog_url ? (
                                <a
                                    href={product.ekatalog_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center rounded-lg border border-brand px-5 py-3 text-sm font-semibold text-brand transition hover:bg-blue-50"
                                >
                                    Buka E-Katalog <span aria-hidden="true" className="ml-2">↗</span>
                                </a>
                            ) : (
                                <span className="inline-flex items-center rounded-lg border border-slate-200 px-5 py-3 text-sm text-slate-400">
                                    Link E-Katalog belum tersedia
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <h2 className="text-xl font-semibold text-navy">Spesifikasi</h2>
                    {product.specifications.length > 0 ? (
                        <dl className="mt-5 divide-y divide-slate-100">
                            {product.specifications.map((specification, index) => (
                                <div key={`${specification.label}-${index}`} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,1fr)_2fr] sm:gap-6">
                                    <dt className="text-sm font-medium text-slate-600">{specification.label}</dt>
                                    <dd className="text-sm text-slate-800">{specification.value}</dd>
                                </div>
                            ))}
                        </dl>
                    ) : (
                        <p className="mt-4 text-sm text-slate-500">Spesifikasi produk belum tersedia.</p>
                    )}
                </section>

                <div className="mt-8">
                    <Link href={route("catalog.index")} className="text-sm font-semibold text-brand hover:text-blue-800">
                        ← Kembali ke katalog
                    </Link>
                </div>
            </section>
        </PublicLayout>
    );
}
