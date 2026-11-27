import { Link } from '@inertiajs/react';

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export default function Pagination({ links }: { links: PaginationLink[] }) {
    if (links.length < 4) return null;

    return (
        <nav className="flex flex-wrap justify-end gap-1" aria-label="Navigasi halaman">
            {links.map((link, index) =>
                link.url ? (
                    <Link
                        key={`${link.label}-${index}`}
                        href={link.url}
                        className={`rounded-md border px-3 py-2 text-sm ${
                            link.active ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-200 bg-white text-slate-700'
                        }`}
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                ) : (
                    <span
                        key={`${link.label}-${index}`}
                        className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400"
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                ),
            )}
        </nav>
    );
}
