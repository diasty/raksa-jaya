import { PropsWithChildren, ReactNode } from 'react';
import { Head, Link } from '@inertiajs/react';
import { User } from '@/types';

export default function AdminLayout({
    user,
    title,
    children,
}: PropsWithChildren<{ user: User; title: string; children: ReactNode }>) {
    const links = [
        ...(user.role === 'admin' ? [
            { label: 'Dashboard', href: route('admin.dashboard'), active: route().current('admin.dashboard') },
            { label: 'Kategori', href: route('admin.categories.index'), active: route().current('admin.categories.*') },
            { label: 'Produk', href: route('admin.products.index'), active: route().current('admin.products.*') },
        ] : []),
        ...(['admin', 'finance', 'viewer'].includes(user.role) ? [
            { label: 'Keuangan', href: route('admin.finance.dashboard'), active: route().current('admin.finance.*') },
        ] : []),
        { label: 'Transaksi', href: route('admin.sales.index'), active: route().current('admin.sales.*') },
    ];

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">
            <Head title={`${title} | Admin`} />
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
                    <Link href={route('admin.dashboard')} className="text-lg font-bold text-slate-900">
                        Raksa Jaya <span className="text-sm font-medium text-blue-700">Admin</span>
                    </Link>
                    <nav className="flex flex-wrap items-center gap-2">
                        {links.map((link) => (
                            <Link
                                key={link.label}
                                href={link.href}
                                className={`rounded-lg px-3 py-2 text-sm font-medium ${
                                    link.active ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                {link.label}
                            </Link>
                        ))}
                        <span className="ml-2 hidden text-sm text-slate-500 sm:inline">{user.name}</span>
                        <Link href="/" className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">
                            Lihat situs
                        </Link>
                        <Link
                            href={route('logout')}
                            method="post"
                            as="button"
                            className="rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                            Keluar
                        </Link>
                    </nav>
                </div>
            </header>
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
        </div>
    );
}
