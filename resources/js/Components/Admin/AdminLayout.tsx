import { PropsWithChildren, ReactNode, useEffect, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    Banknote,
    Building2,
    Calculator,
    CalendarDays,
    ChevronDown,
    CircleDot,
    ClipboardCheck,
    CreditCard,
    ExternalLink,
    FileText,
    Landmark,
    LayoutDashboard,
    LogOut,
    Menu,
    Package,
    PanelLeftClose,
    PanelLeftOpen,
    Percent,
    Receipt,
    RotateCcw,
    Tags,
    TrendingUp,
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
    const canManageTransactions = ['admin', 'sales', 'finance'].includes(user.role);
    const canManageFinance = ['admin', 'finance'].includes(user.role);
    const canViewFinance = ['admin', 'finance', 'viewer'].includes(user.role);
    const query = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);
    const selectedChannel = query.get('channel');
    const selectedCreditType = query.get('credit_type');

    const navGroups: NavGroup[] = [];

    if (isAdmin || canViewFinance) {
        navGroups.push({
            label: 'Dashboard',
            icon: LayoutDashboard,
            items: [
                ...(isAdmin ? [{
                    label: 'Dashboard',
                    href: route('admin.dashboard'),
                    active: route().current('admin.dashboard'),
                    icon: LayoutDashboard,
                }] : []),
                ...(canViewFinance ? [{
                    label: 'Ringkasan',
                    href: route('admin.finance.dashboard'),
                    active: route().current('admin.finance.dashboard'),
                    icon: TrendingUp,
                }] : []),
            ],
        });
    }

    if (canManageTransactions) {
        navGroups.push({
            label: 'Transaksi',
            icon: Receipt,
            items: [
                {
                    label: 'Semua Transaksi',
                    href: route('admin.sales.index'),
                    active: route().current('admin.sales.index') && !selectedChannel && !selectedCreditType,
                    icon: Receipt,
                },
                {
                    label: 'Transaksi Manual',
                    href: route('admin.sales.index', { channel: 'manual' }),
                    active: route().current('admin.sales.index') && selectedChannel === 'manual',
                    icon: FileText,
                },
                {
                    label: 'Transaksi E-Katalog',
                    href: route('admin.sales.index', { channel: 'ekatalog' }),
                    active: route().current('admin.sales.index') && selectedChannel === 'ekatalog',
                    icon: ClipboardCheck,
                },
                ...(canManageFinance ? [{
                    label: 'Pembayaran & Piutang',
                    href: route('admin.sales.payments'),
                    active: route().current('admin.sales.payments'),
                    icon: CreditCard,
                }] : []),
                {
                    label: 'Retur/Koreksi',
                    href: route('admin.sales.index', { credit_type: 'return' }),
                    active: route().current('admin.sales.index') && !!selectedCreditType,
                    icon: RotateCcw,
                },
            ],
        });
    }

    if (canViewFinance) {
        navGroups.push({
            label: 'Keuangan',
            icon: Wallet,
            items: [
                ...(canManageFinance ? [
                    { label: 'Biaya', href: route('admin.finance.expenses'), active: route().current('admin.finance.expenses'), icon: Banknote },
                    { label: 'HPP', href: route('admin.finance.cogs'), active: route().current('admin.finance.cogs'), icon: Calculator },
                ] : []),
                { label: 'Ringkasan Laba', href: route('admin.finance.profit'), active: route().current('admin.finance.profit'), icon: TrendingUp },
                { label: 'Arus Kas', href: route('admin.finance.cash'), active: route().current('admin.finance.cash'), icon: Wallet },
                { label: 'Laporan per Periode', href: route('admin.finance.period'), active: route().current('admin.finance.period'), icon: CalendarDays },
            ],
        });
    }

    if (canManageFinance) {
        navGroups.push({
            label: 'Pajak',
            icon: Landmark,
            items: [
                { label: 'Pengaturan Pajak', href: route('admin.finance.tax.section', { section: 'settings' }), active: route().current('admin.finance.tax.section', { section: 'settings' }) || route().current('admin.finance.tax'), icon: Landmark },
                { label: 'Rekap PPN', href: route('admin.finance.tax.section', { section: 'vat' }), active: route().current('admin.finance.tax.section', { section: 'vat' }), icon: Percent },
                { label: 'Rekap PPh', href: route('admin.finance.tax.section', { section: 'pph' }), active: route().current('admin.finance.tax.section', { section: 'pph' }), icon: Receipt },
                { label: 'Bukti Potong/Pungut', href: route('admin.finance.tax.section', { section: 'withholding' }), active: route().current('admin.finance.tax.section', { section: 'withholding' }), icon: FileText },
                { label: 'Rekonsiliasi', href: route('admin.finance.tax.section', { section: 'reconciliation' }), active: route().current('admin.finance.tax.section', { section: 'reconciliation' }), icon: ClipboardCheck },
            ],
        });
    }

    if (isAdmin) {
        navGroups.push({
            label: 'Katalog',
            icon: Package,
            items: [
                { label: 'Kategori', href: route('admin.categories.index'), active: route().current('admin.categories.*'), icon: Tags },
                { label: 'Produk', href: route('admin.products.index'), active: route().current('admin.products.*'), icon: Package },
            ],
        });
    }

    const home = isAdmin ? route('admin.dashboard') : canManageTransactions ? route('admin.sales.index') : route('admin.finance.dashboard');
    const activeGroup = navGroups.find((group) => group.items.some((item) => item.active))?.label;
    const roleLabel = {
        admin: 'Super Admin',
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
