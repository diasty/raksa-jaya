export const company = {
    name: "CV. Raksa Jaya Perdana",
    business:
        "Penjualan alat komputer, perangkat teknologi informasi, perlengkapan komputer, serta layanan yang berhubungan dengan teknologi informasi dan kelistrikan.",
    address: [
        "Perumahan Griya Mentari Blok H-1",
        "Desa/Kelurahan Sambirejo",
        "Kecamatan Gampengrejo",
        "Kabupaten Kediri",
        "Provinsi Jawa Timur",
        "Kode Pos 64182",
    ],
    email: "cvraksajayaperdana@gmail.com",
    whatsappDisplay: "+62 813-3417-9410",
    whatsappNumber: "6281334179410",
    contactName: "Tim Marketing Ganesa Pradana",
    logoPath: "/images/logo-raksa-jaya-perdana.png",
    heroTitle: "Solusi Kebutuhan Komputer dan Teknologi Informasi",
    heroSubtitle:
        "CV. Raksa Jaya Perdana menyediakan berbagai pilihan perangkat komputer dan perlengkapan teknologi informasi untuk mendukung kebutuhan Anda.",
    generalInquiry:
        "Halo Tim Marketing Ganesa Pradana, saya ingin bertanya mengenai produk CV. Raksa Jaya Perdana.",
} as const;

export const publicNavigation = [
    { label: "Beranda", routeName: "home" },
    { label: "Profil Perusahaan", routeName: "company.profile" },
    { label: "Katalog Produk", routeName: "catalog.index" },
    { label: "Kontak", routeName: "contact" },
] as const;

export function whatsappLink(message: string = company.generalInquiry): string {
    return `https://wa.me/${company.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
