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

export const metadata: Metadata = {
  title: "Kavia Graduation | Foto & Video Wisuda Yogyakarta, Solo, Semarang",
  description:
    "Kavia Graduation (@kaviagraduation) melayani sesi foto dan video wisuda editorial di Yogyakarta (YK), Solo (SOC), dan Semarang (SMG). Timeless, Elegant, Meaningful.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kavia Grads.",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  keywords: [
    "foto wisuda jogja",
    "fotografer wisuda yogyakarta",
    "foto wisuda solo",
    "foto wisuda semarang",
    "kavia graduation",
    "jasa foto wisuda UNY UGM UII",
  ],
  openGraph: {
    title: "Kavia Graduation | Foto & Video Wisuda Jogja, Solo, Semarang",
    description:
      "Where Moments Become Memories. Timeless, Elegant, Meaningful graduation photo & video in Yogyakarta, Solo, and Semarang.",
    type: "website",
    locale: "id_ID",
    siteName: "Kavia Graduation",
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfessionalService",
      name: "Kavia Graduation",
      alternateName: "Kavia Grads.",
      description:
        "Graduation photo and video service covering Yogyakarta, Solo, and Semarang.",
      areaServed: [
        { "@type": "City", name: "Yogyakarta" },
        { "@type": "City", name: "Surakarta" },
        { "@type": "City", name: "Semarang" },
      ],
      sameAs: [
        "https://www.instagram.com/kaviagraduation/",
        "https://www.tiktok.com/@kavia.graduation",
      ],
    },
    {
      "@type": "ImageGallery",
      name: "Portofolio Foto Wisuda Kavia Graduation",
      description:
        "Koleksi potret wisuda outdoor kampus dan indoor heritage di Yogyakarta, Solo, dan Semarang.",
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
