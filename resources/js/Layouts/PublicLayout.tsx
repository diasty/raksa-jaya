import Footer from "@/Components/Public/Footer";
import Navbar from "@/Components/Public/Navbar";
import WhatsAppButton from "@/Components/Public/WhatsAppButton";
import { PropsWithChildren } from "react";

export default function PublicLayout({ children }: PropsWithChildren) {
    return (
        <div className="flex min-h-screen flex-col bg-mist text-slate-700">
            <Navbar />
            <main id="konten" className="flex-1 pb-24">
                {children}
            </main>
            <Footer />
            <WhatsAppButton />
        </div>
    );
}
