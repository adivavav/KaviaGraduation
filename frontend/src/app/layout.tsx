import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { PreferencesProvider } from "@/lib/preferences";
import { PwaManager } from "@/components/PwaManager";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1F2A44" },
    { media: "(prefers-color-scheme: dark)", color: "#172035" },
  ],
  viewportFit: "cover",
};

const SITE_URL = "https://kaviagraduation.pages.dev";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "Kavia Graduation",
  title: {
    default: "Kavia Graduation | Jasa Fotografer & Foto Wisuda Jogja, Solo, Semarang",
    template: "%s | Kavia Graduation",
  },
  description:
    "Jasa fotografer & foto wisuda profesional di Yogyakarta, Solo, dan Semarang mulai Rp 250.000. Paket personal, keluarga, couple, grup, outdoor kampus & venue heritage. Cek slot & booking online.",
  alternates: {
    canonical: "/",
  },
  verification: {
    google: "6wy2M7ct0z7qseFYf-AroXloZiOReLxK_v-3xI0QEAI",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Kavia Grads.",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/icons/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icons/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: [{ url: "/favicon.ico", type: "image/x-icon" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  keywords: [
    "fotografer wisuda jogja",
    "jasa foto wisuda yogyakarta",
    "foto wisuda solo",
    "fotografer wisuda semarang",
    "harga foto wisuda jogja",
    "paket foto wisuda keluarga",
    "foto wisuda outdoor kampus",
    "foto wisuda UGM UNY UII UMY UPN UIN",
    "foto wisuda UNS UMS UNDIP UNNES",
    "fotografer wisuda murah berkualitas",
    "kavia graduation",
    "kavia grads",
  ],
  openGraph: {
    title: "Kavia Graduation | Jasa Fotografer & Foto Wisuda Jogja, Solo, Semarang",
    description:
      "Abadikan momen kelulusan bersama fotografer wisuda profesional di Yogyakarta, Solo, dan Semarang. Paket mulai Rp 250.000, unlimited shoot 60 menit, semua file via Google Drive.",
    url: SITE_URL,
    type: "website",
    locale: "id_ID",
    siteName: "Kavia Graduation",
    images: [
      {
        url: "/images/kavia/tt-sekar-kedhaton.jpg",
        width: 1200,
        height: 630,
        alt: "Kavia Graduation - Jasa Fotografer & Foto Wisuda Yogyakarta, Solo, Semarang",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kavia Graduation | Jasa Fotografer & Foto Wisuda Jogja, Solo, Semarang",
    description:
      "Jasa fotografer & foto wisuda editorial di Yogyakarta, Solo, dan Semarang mulai Rp 250.000. Cek jadwal & booking online.",
    images: ["/images/kavia/tt-sekar-kedhaton.jpg"],
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfessionalService",
      "@id": `${SITE_URL}/#organization`,
      name: "Kavia Graduation",
      alternateName: ["Kavia Grads.", "Kavia Graduation Photography"],
      url: SITE_URL,
      telephone: "+628979645145",
      logo: `${SITE_URL}/icons/icon-512.png`,
      image: `${SITE_URL}/images/kavia/tt-sekar-kedhaton.jpg`,
      priceRange: "Rp 250.000 - Rp 550.000",
      description:
        "Jasa fotografer dan dokumentasi foto video wisuda profesional bergaya timeless, elegant, dan meaningful untuk area Yogyakarta, Solo, dan Semarang.",
      areaServed: [
        { "@type": "City", name: "Yogyakarta" },
        { "@type": "AdministrativeArea", name: "Sleman" },
        { "@type": "AdministrativeArea", name: "Bantul" },
        { "@type": "City", name: "Surakarta" },
        { "@type": "City", name: "Semarang" },
      ],
      sameAs: [
        "https://www.instagram.com/kaviagraduation/",
        "https://www.tiktok.com/@kavia.graduation",
      ],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Paket Foto Wisuda Kavia Graduation",
        itemListElement: [
          {
            "@type": "Offer",
            name: "Pre/Post Graduation",
            price: "250000",
            priceCurrency: "IDR",
            description: "60 menit unlimited shoot, 1 lokasi, 1 wisudawan & keluarga, all file via Google Drive + 15 file edit.",
          },
          {
            "@type": "Offer",
            name: "Personal Packages",
            price: "275000",
            priceCurrency: "IDR",
            description: "60 menit unlimited shoot, 1 lokasi, 1 wisudawan, all file via Google Drive + 20 file edit.",
          },
          {
            "@type": "Offer",
            name: "Family Packages",
            price: "300000",
            priceCurrency: "IDR",
            description: "60 menit unlimited shoot, 1 lokasi, 1 wisudawan & keluarga, all file via Google Drive + 20 file edit.",
          },
          {
            "@type": "Offer",
            name: "Couple Packages",
            price: "375000",
            priceCurrency: "IDR",
            description: "60 menit unlimited shoot, 1 lokasi, 2 wisudawan, all file via Google Drive + 25 file edit.",
          },
          {
            "@type": "Offer",
            name: "Group Session",
            price: "550000",
            priceCurrency: "IDR",
            description: "60 menit unlimited shoot, 1 lokasi, hingga 5 wisudawan, all file via Google Drive + 30 file edit.",
          },
        ],
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Kavia Graduation",
      alternateName: ["Kavia Grads.", "Kavia Graduation Photography"],
      inLanguage: "id-ID",
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "Berapa harga paket jasa foto wisuda di Kavia Graduation?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Harga paket foto wisuda Kavia Graduation mulai dari Rp 250.000 (Pre/Post Graduation), Rp 275.000 (Personal Packages), Rp 300.000 (Family Packages), Rp 375.000 (Couple Packages), hingga Rp 550.000 (Group Session untuk 5 wisudawan). Semua paket sudah termasuk 60 menit unlimited shoot dan seluruh file asli via Google Drive.",
          },
        },
        {
          "@type": "Question",
          name: "Area dan kampus mana saja yang dilayani oleh fotografer Kavia Graduation?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Kavia Graduation melayani seluruh kampus dan venue outdoor/heritage di Yogyakarta (UGM, UNY, UII, UMY, UPN, UIN Sunan Kalijaga, UAD, USD, Atma Jaya, Amikom, dan lainnya), Solo (UNS, UMS, ISI Surakarta, dll.), serta Semarang (UNDIP, UNNES, UDINUS, Unika Soegijapranata, dll.).",
          },
        },
        {
          "@type": "Question",
          name: "Bagaimana cara booking jadwal foto wisuda agar tidak bentrok?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Anda dapat langsung memilih tanggal dan slot jam (Pagi, Siang, atau Sore) di kalender reservasi online pada website ini. Slot yang sudah dipesan otomatis terkunci sehingga tidak terjadi double booking.",
          },
        },
        {
          "@type": "Question",
          name: "Berapa lama hasil foto wisuda dikirim?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Seluruh file asli dan hasil edit pilihan dikirim melalui Google Drive dalam waktu 3 sampai 14 hari kerja setelah sesi foto selesai.",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={jakarta.variable}
    >
      <body className="antialiased">
        <a href="#main-content" className="skip-link">
          Langsung ke konten utama
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <PreferencesProvider>
          <PwaManager />
          {children}
        </PreferencesProvider>
      </body>
    </html>
  );
}
