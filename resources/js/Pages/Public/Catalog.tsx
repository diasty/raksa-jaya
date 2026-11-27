import PageIntro from "@/Components/Public/PageIntro";
import PublicLayout from "@/Layouts/PublicLayout";
import { Head, Link, router } from "@inertiajs/react";
import { FormEvent, useState } from "react";

type CatalogProduct = {
    id: number;
    name: string;
    slug: string;
    brand: string | null;
    model: string | null;
    price: number | null;
    description: string | null;
    image_url: string | null;
    ekatalog_url: string | null;
    is_featured: boolean;
    category: { name: string; slug: string };
};

type CatalogProps = {
    products: {
        data: CatalogProduct[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    categories: { id: number; name: string; slug: string; products_count: number }[];
    brands: string[];
    filters: { q: string; category: string; brand: string; featured: boolean };
};

export default function Catalog({ products, categories, brands, filters }: CatalogProps) {
    const [query, setQuery] = useState(filters.q);
    const [category, setCategory] = useState(filters.category);
    const [brand, setBrand] = useState(filters.brand);
    const [featured, setFeatured] = useState(filters.featured);

    const applyFilters = (overrides: Partial<{ q: string; category: string; brand: string; featured: boolean }> = {}) => {
        const next = { q: query, category, brand, featured, ...overrides };
        setQuery(next.q);
        setCategory(next.category);
        setBrand(next.brand);
        setFeatured(next.featured);

        const params: Record<string, string> = {};
        if (next.q.trim()) params.q = next.q.trim();
        if (next.category) params.category = next.category;
        if (next.brand) params.brand = next.brand;
        if (next.featured) params.featured = "1";

        router.get(route("catalog.index"), params, {
            preserveScroll: true,
            preserveState: false,
            replace: true,
        });
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        applyFilters();
    };

    const resetFilters = () => {
        setQuery("");
        setCategory("");
        setBrand("");
        setFeatured(false);
        router.get(route("catalog.index"), {}, { preserveScroll: true, preserveState: false });
    };

    const firstItem = products.total === 0 ? 0 : (products.current_page - 1) * products.per_page + 1;
    const lastItem = Math.min(products.current_page * products.per_page, products.total);
    const hasFilters = Boolean(filters.q || filters.category || filters.brand || filters.featured);

    return (
        <PublicLayout>
            <Head title="Katalog Produk" />
            <PageIntro
                title="Katalog Produk"
                description="Temukan perangkat komputer dan perlengkapan teknologi informasi sesuai kebutuhan Anda."
            />
            <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                <div className="mb-8">
                    <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Jelajahi kategori</h2>
                    <div className="flex gap-2 overflow-x-auto pb-2">
                        <button
                            type="button"
                            onClick={() => applyFilters({ category: "" })}
                            aria-pressed={!category}
                            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${
                                !category ? "border-brand bg-brand text-white" : "border-slate-200 bg-white text-slate-700 hover:border-brand hover:text-brand"
                            }`}
                        >
                            Semua kategori
                        </button>
                        {categories.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => applyFilters({ category: item.slug })}
                                aria-pressed={category === item.slug}
                                className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${
                                    category === item.slug ? "border-brand bg-brand text-white" : "border-slate-200 bg-white text-slate-700 hover:border-brand hover:text-brand"
                                }`}
                            >
                                {item.name} <span className={category === item.slug ? "text-blue-100" : "text-slate-400"}>({item.products_count})</span>
                            </button>
                        ))}
                    </div>
                </div>

                <form onSubmit={submit} className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="grid gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
                        <div>
                            <label htmlFor="catalog-search" className="mb-1.5 block text-sm font-medium text-slate-700">Cari produk</label>
                            <input
                                id="catalog-search"
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Nama, merek, model..."
                                maxLength={100}
                                className="w-full rounded-lg border-slate-300 text-sm shadow-sm focus:border-brand focus:ring-brand"
                            />
                        </div>
                        <div>
                            <label htmlFor="catalog-category" className="mb-1.5 block text-sm font-medium text-slate-700">Kategori</label>
                            <select
                                id="catalog-category"
                                value={category}
                                onChange={(event) => setCategory(event.target.value)}
                                className="w-full rounded-lg border-slate-300 text-sm shadow-sm focus:border-brand focus:ring-brand"
                            >
                                <option value="">Semua kategori</option>
                                {categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="catalog-brand" className="mb-1.5 block text-sm font-medium text-slate-700">Merek</label>
                            <select
                                id="catalog-brand"
                                value={brand}
                                onChange={(event) => setBrand(event.target.value)}
                                className="w-full rounded-lg border-slate-300 text-sm shadow-sm focus:border-brand focus:ring-brand"
                            >
                                <option value="">Semua merek</option>
                                {brands.map((item) => <option key={item} value={item}>{item}</option>)}
                            </select>
                        </div>
                        <button type="submit" className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700">
                            Terapkan
                        </button>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <label className="flex items-center gap-2 text-sm text-slate-600">
                            <input
                                type="checkbox"
                                checked={featured}
                                onChange={(event) => setFeatured(event.target.checked)}
                                className="rounded border-slate-300 text-brand focus:ring-brand"
                            />
                            Tampilkan produk unggulan saja
                        </label>
                        <button type="button" onClick={resetFilters} className="text-sm font-medium text-slate-500 underline decoration-slate-300 underline-offset-4 hover:text-brand">
                            Hapus semua filter
                        </button>
                    </div>
                </form>

                <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xl font-semibold text-navy">Daftar produk</h2>
                    <p className="text-sm text-slate-500">
                        {products.total > 0 ? `Menampilkan ${firstItem}–${lastItem} dari ${products.total} produk` : "Tidak ada produk ditemukan"}
                    </p>
                </div>

                {products.data.length > 0 ? (
                    <>
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {products.data.map((product) => (
                                <article key={product.id} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                                    <div className="relative aspect-[4/3] bg-slate-100">
                                        {product.image_url ? (
                                            <img src={product.image_url} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
                                        ) : (
                                            <div className="flex h-full items-center justify-center text-sm text-slate-400">Gambar belum tersedia</div>
                                        )}
                                        {product.is_featured && (
                                            <span className="absolute left-3 top-3 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Unggulan</span>
                                        )}
                                    </div>
                                    <div className="flex flex-1 flex-col p-5">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-brand">{product.category.name}</p>
                                        <h3 className="mt-2 text-lg font-semibold leading-snug text-navy">{product.name}</h3>
                                        {product.price !== null && (
                                            <p className="mt-2 text-base font-bold text-navy">
                                                {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(product.price)}
                                            </p>
                                        )}
                                        {(product.brand || product.model) && (
                                            <p className="mt-1 text-sm text-slate-500">{[product.brand, product.model].filter(Boolean).join(" · ")}</p>
                                        )}
                                        {product.description && <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{product.description}</p>}
                                        <div className="mt-auto flex flex-wrap items-center gap-4 pt-5">
                                            <Link
                                                href={route("catalog.show", product.slug)}
                                                className="inline-flex items-center rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                                            >
                                                Detail produk
                                            </Link>
                                            {product.ekatalog_url && (
                                                <a
                                                    href={product.ekatalog_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-sm font-semibold text-brand hover:text-blue-800"
                                                >
                                                    E-Katalog <span aria-hidden="true" className="ml-1">↗</span>
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                        {products.last_page > 1 && (
                            <nav aria-label="Navigasi halaman katalog" className="mt-8 flex flex-wrap justify-center gap-1">
                                {products.links.map((link, index) => link.url ? (
                                    <Link
                                        key={`${link.label}-${index}`}
                                        href={link.url}
                                        preserveScroll
                                        className={`rounded-lg border px-3.5 py-2 text-sm ${
                                            link.active ? "border-brand bg-brand text-white" : "border-slate-200 bg-white text-slate-700 hover:border-brand hover:text-brand"
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ) : (
                                    <span
                                        key={`${link.label}-${index}`}
                                        className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-400"
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </nav>
                        )}
                    </>
                ) : (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                        <h3 className="text-lg font-semibold text-navy">{hasFilters ? "Produk tidak ditemukan" : "Belum ada produk aktif"}</h3>
                        <p className="mt-2 text-sm text-slate-500">
                            {hasFilters ? "Coba ubah kata pencarian atau filter yang dipilih." : "Produk akan ditampilkan di sini setelah ditambahkan ke katalog."}
                        </p>
                        {hasFilters && (
                            <button type="button" onClick={resetFilters} className="mt-5 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                                Tampilkan semua produk
                            </button>
                        )}
                    </div>
                )}
            </section>
        </PublicLayout>
    );
}
