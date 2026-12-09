import { PropsWithChildren, ReactNode, useEffect, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    Building2,
    Calculator,
    ChevronDown,
    CircleDot,
    ExternalLink,
    FileText,
    LayoutDashboard,
    LogOut,
    Menu,
    Package,
    PanelLeftClose,
    PanelLeftOpen,
    Percent,
    Receipt,
    Tags,
    UserRound,
    Wallet,
    X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { User } from '@/types';

type NavItem = { label: string; href: string; active: boolean; icon: LucideIcon };
type NavGroup = { label: string; items: NavItem[]; icon: LucideIcon };

export default function AdminLayout({
    user,
    title,
    children,
}: PropsWithChildren<{ user: User; title: string; children: ReactNode }>) {
    const isAdmin = user.role === 'admin';
    const isOwner = user.role === 'owner';

    const navGroups: NavGroup[] = [];

    if (isAdmin) {
        navGroups.push({
            label: 'Dashboard',
            icon: LayoutDashboard,
            items: [
                { label: 'Dashboard', href: route('admin.dashboard'), active: route().current('admin.dashboard'), icon: LayoutDashboard },
            ],
        });
    }

    if (isAdmin || isOwner) {
        navGroups.push({
            label: 'Katalog & Website',
            icon: ExternalLink,
            items: [
                { label: 'Kategori', href: route('admin.categories.index'), active: route().current('admin.categories.*'), icon: Tags },
                { label: 'Produk', href: route('admin.products.index'), active: route().current('admin.products.*'), icon: Package },
            ],
        });
    }

    if (isAdmin || isOwner) {
        navGroups.push({
            label: 'Pengadaan & Persediaan',
            icon: Package,
            items: [
                { label: 'Pemasok', href: route('admin.pemasok.index'), active: route().current('admin.pemasok.*'), icon: Building2 },
                { label: 'Pembelian', href: route('admin.pembelian.index'), active: route().current('admin.pembelian.*'), icon: Package },
                { label: 'Persediaan', href: route('admin.persediaan.index'), active: route().current('admin.persediaan.*'), icon: Package },
            ],
        });
    }

    if (isAdmin || isOwner) {
        navGroups.push({
            label: 'Penjualan & Pelaporan',
            icon: Receipt,
            items: [
                { label: 'Penjualan', href: route('admin.penjualan.index'), active: route().current('admin.penjualan.*'), icon: Receipt },
                ...(isOwner ? [{ label: 'Pengaturan Pajak', href: route('admin.pengaturan-pajak.index'), active: route().current('admin.pengaturan-pajak.*'), icon: Percent }] : []),
                { label: 'Laba Rugi', href: route('admin.laporan.laba-rugi'), active: route().current('admin.laporan.laba-rugi'), icon: Calculator },
                { label: 'Arus Kas', href: route('admin.laporan.arus-kas'), active: route().current('admin.laporan.arus-kas'), icon: Wallet },
            ],
        });
    }

    const home = isOwner
        ? route('admin.pembelian.index')
        : isAdmin
            ? route('admin.dashboard')
            : route('home');
    const activeGroup = navGroups.find((group) => group.items.some((item) => item.active))?.label;
    const roleLabel = {
        admin: 'Super Admin',
        owner: 'Owner',
        sales: 'Staf Penjualan',
        finance: 'Keuangan',
        viewer: 'Viewer',
    }[user.role];
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => Object.fromEntries(
        navGroups.map((group) => [group.label, group.items.some((item) => item.active)]),
    ));

    useEffect(() => {
        if (activeGroup) {
            setOpenGroups((current) => ({ ...current, [activeGroup]: true }));
        }
    }, [activeGroup]);

    const toggleGroup = (label: string) => {
        setOpenGroups((current) => ({ ...current, [label]: !current[label] }));
    };

    return (
        <div className="min-h-screen bg-slate-100 text-slate-800">
            <Head title={`${title} | Admin`} />

            {mobileOpen && (
                <button
                    type="button"
                    aria-label="Tutup menu navigasi"
                    onClick={() => setMobileOpen(false)}
                    className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-[1px] lg:hidden"
                />
            )}

            <aside className={`fixed inset-y-0 left-0 z-50 flex h-screen flex-col overflow-hidden border-r border-white/10 bg-gradient-to-b from-[#101d36] via-[#142541] to-[#0d1830] text-slate-200 shadow-2xl shadow-slate-950/20 transition-[width,transform] duration-300 ease-in-out lg:translate-x-0 ${
                collapsed ? 'lg:w-[82px]' : 'lg:w-[280px]'
            } ${mobileOpen ? 'translate-x-0 w-[280px]' : '-translate-x-full w-[280px]'}`}>
                <div className={`flex h-[84px] shrink-0 items-center border-b border-white/10 ${collapsed ? 'lg:justify-center lg:px-3' : 'justify-between px-5'}`}>
                    <Link href={home} onClick={() => setMobileOpen(false)} className="flex min-w-0 items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300 ring-1 ring-blue-300/20">
                            <Building2 size={23} strokeWidth={1.9} />
                        </span>
                        <span className={collapsed ? 'lg:hidden' : ''}>
                            <span className="block whitespace-nowrap text-sm font-bold tracking-wide text-white">Raksa Jaya</span>
                            <span className="mt-0.5 block text-[11px] font-medium uppercase tracking-[0.18em] text-blue-300">Admin Panel</span>
                        </span>
                    </Link>
                    <button
                        type="button"
                        aria-label="Tutup menu"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className={`flex items-center px-4 py-4 ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}>
                    <div className={`flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.045] p-3 ${collapsed ? 'lg:hidden' : 'w-full'}`}>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-400/15 text-blue-200">
                            <UserRound size={18} />
                        </span>
                        <span className="min-w-0">
                            <span className="block truncate text-xs font-semibold text-white">{user.name}</span>
                            <span className="mt-0.5 block text-[10px] uppercase tracking-wider text-blue-300">{roleLabel}</span>
                        </span>
                        <CircleDot size={13} className="ml-auto shrink-0 fill-emerald-400 text-emerald-400" />
                    </div>
                </div>

                <nav aria-label="Navigasi administrasi" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pb-5">
                    {navGroups.map((group) => {
                        const GroupIcon = group.icon;
                        const isOpen = !!openGroups[group.label];
                        const groupActive = group.items.some((item) => item.active);

                        return (
                            <section key={group.label}>
                                <button
                                    type="button"
                                    aria-expanded={isOpen}
                                    onClick={() => toggleGroup(group.label)}
                                    title={collapsed ? group.label : undefined}
                                    className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-bold uppercase tracking-[0.13em] transition ${
                                        groupActive ? 'text-blue-200' : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
                                    } ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}
                                >
                                    <GroupIcon size={18} strokeWidth={1.9} className="shrink-0" />
                                    <span className={collapsed ? 'lg:hidden' : ''}>{group.label}</span>
                                    <ChevronDown size={15} className={`ml-auto transition-transform ${isOpen ? 'rotate-180' : ''} ${collapsed ? 'lg:hidden' : ''}`} />
                                </button>

                                {isOpen && (
                                    <div className={`mt-1 space-y-1 ${collapsed ? 'lg:px-2' : 'pl-3'}`}>
                                        {group.items.map((item) => {
                                            const ItemIcon = item.icon;
                                            return (
                                                <Link
                                                    key={item.label}
                                                    href={item.href}
                                                    onClick={() => setMobileOpen(false)}
                                                    title={collapsed ? item.label : undefined}
                                                    aria-current={item.active ? 'page' : undefined}
                                                    className={`relative flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition duration-150 ${
                                                        item.active
                                                            ? 'bg-blue-500/15 text-white shadow-sm ring-1 ring-inset ring-blue-300/15 before:absolute before:bottom-2 before:left-0 before:top-2 before:w-[3px] before:rounded-full before:bg-blue-400'
                                                            : 'text-slate-400 hover:bg-white/[0.07] hover:text-slate-100'
                                                    } ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}
                                                >
                                                    <ItemIcon size={17} strokeWidth={1.8} className={`shrink-0 ${item.active ? 'text-blue-300' : 'text-slate-500'}`} />
                                                    <span className={collapsed ? 'lg:hidden' : ''}>{item.label}</span>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>
                        );
                    })}
                </nav>

                <div className={`flex shrink-0 items-center justify-between border-t border-white/10 p-3 ${collapsed ? 'lg:justify-center' : ''}`}>
                    <p className={`px-2 pb-2 text-[10px] font-medium uppercase tracking-[0.15em] text-slate-500 ${collapsed ? 'lg:hidden' : ''}`}>
                        CV. Raksa Jaya Perdana
                    </p>
                    <button
                        type="button"
                        onClick={() => setCollapsed((value) => !value)}
                        aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
                        title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
                        className="hidden rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:inline-flex"
                    >
                        {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
                    </button>
                </div>
            </aside>

            <div className={`min-h-screen transition-[padding] duration-300 ${collapsed ? 'lg:pl-[82px]' : 'lg:pl-[280px]'}`}>
                <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 shadow-sm shadow-slate-900/[0.025] backdrop-blur">
                    <div className="flex min-h-[76px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                        <div className="flex min-w-0 items-center gap-3">
                            <button
                                type="button"
                                aria-label="Buka menu navigasi"
                                aria-expanded={mobileOpen}
                                onClick={() => setMobileOpen(true)}
                                className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 lg:hidden"
                            >
                                <Menu size={19} />
                            </button>
                            <div className="min-w-0">
                                <p className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 sm:block">CV. Raksa Jaya Perdana</p>
                                <h1 className="truncate text-base font-bold text-slate-900 sm:mt-0.5 sm:text-lg">{title}</h1>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                            <div className="hidden items-center gap-2.5 border-r border-slate-200 pr-3 sm:flex">
                                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-700 ring-1 ring-blue-100">
                                    <UserRound size={17} />
                                </span>
                                <span className="max-w-36">
                                    <span className="block truncate text-xs font-semibold text-slate-800">{user.name}</span>
                                    <span className="mt-0.5 block text-[10px] font-medium text-slate-500">{roleLabel}</span>
                                </span>
                            </div>
                            <Link
                                href="/"
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 sm:px-3.5 sm:text-sm"
                            >
                                <ExternalLink size={15} />
                                <span className="hidden sm:inline">Lihat Situs</span>
                            </Link>
                            <Link
                                href={route('logout')}
                                method="post"
                                as="button"
                                className="inline-flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 sm:px-3.5 sm:text-sm"
                            >
                                <LogOut size={15} />
                                <span className="hidden sm:inline">Keluar</span>
                            </Link>
                        </div>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
                    {children}
                </main>
            </div>
        </div>
    );
}
