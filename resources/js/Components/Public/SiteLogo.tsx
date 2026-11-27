import { company } from "@/data/company";

export default function SiteLogo({ className = "h-11 w-11" }: { className?: string }) {
    return (
        <img
            src={company.logoPath}
            alt={`Logo ${company.name}`}
            className={`object-contain ${className}`}
        />
    );
}
