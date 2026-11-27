import { company, publicNavigation, whatsappLink } from "@/data/company";
import SiteLogo from "@/Components/Public/SiteLogo";
import { Link } from "@inertiajs/react";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

export default function Navbar() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const media = window.matchMedia("(min-width: 1024px)");
        const closeOnDesktop = () => {
            if (media.matches) {
                setOpen(false);
            }
        };

        media.addEventListener("change", closeOnDesktop);

        return () => media.removeEventListener("change", closeOnDesktop);
    }, []);

    return (
        <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
            <a
                href="#konten"
                className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy focus:shadow"
            >
                Loncat ke konten
            </a>

            <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                <Link href={route("home")} className="flex min-w-0 items-center gap-3 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                    <SiteLogo />
                    <span className="truncate text-sm font-semibold text-navy sm:text-base">{company.name}</span>
                </Link>

                <nav aria-label="Menu utama" className="hidden items-center gap-6 lg:flex">
                    {publicNavigation.map((item) => {
                        const active = route().current(item.routeName);

                        return (
                            <Link
                                key={item.routeName}
                                href={route(item.routeName)}
                                aria-current={active ? "page" : undefined}
                                className={`rounded-md text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand ${
                                    active ? "text-brand" : "text-slate-600 hover:text-navy"
                                }`}
                            >
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="flex items-center gap-2">
                    <a
                        href={whatsappLink()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy sm:inline-flex"
                    >
                        Hubungi Kami
                    </a>
                    <button
                        type="button"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-navy hover:bg-mist focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:hidden"
                        aria-expanded={open}
                        aria-controls="navigasi-mobile"
                        onClick={() => setOpen((current) => !current)}
                    >
                        <span className="sr-only">{open ? "Tutup menu" : "Buka menu"}</span>
                        {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
                    </button>
                </div>
            </div>

            {open && (
                <nav id="navigasi-mobile" aria-label="Menu utama mobile" className="border-t border-slate-200 bg-white lg:hidden">
                    <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 sm:px-6">
                        {publicNavigation.map((item) => {
                            const active = route().current(item.routeName);

                            return (
                                <Link
                                    key={item.routeName}
                                    href={route(item.routeName)}
                                    aria-current={active ? "page" : undefined}
                                    onClick={() => setOpen(false)}
                                    className={`rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                                        active ? "bg-mist text-brand" : "text-slate-700 hover:bg-mist"
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                        <a
                            href={whatsappLink()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 rounded-lg bg-brand px-3 py-2 text-center text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
                        >
                            Hubungi Kami
                        </a>
                    </div>
                </nav>
            )}
        </header>
    );
}
