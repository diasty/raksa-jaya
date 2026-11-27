import SiteLogo from "@/Components/Public/SiteLogo";
import { company, publicNavigation, whatsappLink } from "@/data/company";
import { Link } from "@inertiajs/react";

export default function Footer() {
    return (
        <footer className="bg-navy text-white">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
                <div className="lg:col-span-2">
                    <div className="flex items-center gap-3">
                        <SiteLogo className="h-12 w-12 rounded-md bg-white p-1" />
                        <p className="text-base font-semibold">{company.name}</p>
                    </div>
                    <p className="mt-4 max-w-md text-sm leading-6 text-slate-200">{company.business}</p>
                </div>

                <div>
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Navigasi</h2>
                    <ul className="mt-4 space-y-2">
                        {publicNavigation.map((item) => (
                            <li key={item.routeName}>
                                <Link
                                    href={route(item.routeName)}
                                    className="text-sm text-white underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                                >
                                    {item.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>

                <div>
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Kontak</h2>
                    <address className="mt-4 space-y-2 text-sm not-italic leading-6 text-slate-100">
                        {company.address.map((line) => (
                            <span key={line} className="block">
                                {line}
                            </span>
                        ))}
                        <a className="block underline-offset-4 hover:underline" href={`mailto:${company.email}`}>
                            {company.email}
                        </a>
                        <a
                            className="block underline-offset-4 hover:underline"
                            href={whatsappLink()}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            WhatsApp {company.whatsappDisplay}
                        </a>
                        <span className="block text-slate-300">{company.contactName}</span>
                    </address>
                </div>
            </div>
            <div className="border-t border-white/10">
                <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-slate-300 sm:px-6 lg:px-8">
                    © {new Date().getFullYear()} {company.name}
                </p>
            </div>
        </footer>
    );
}
