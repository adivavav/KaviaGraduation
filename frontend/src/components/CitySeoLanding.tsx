import React from "react";
import Link from "next/link";
import {
  COVERAGE_BY_CITY,
  FALLBACK_PACKAGES,
  VERIFIED_BRAND,
} from "@/lib/catalog";
import { KaviaApertureMark } from "@/components/BrandIcons";

interface CitySeoLandingProps {
  cityKey: "Yogyakarta" | "Solo" | "Semarang";
  cityDisplay: string;
  slug: string;
  headline: string;
  lead: string;
  heroImage: string;
  heroAlt: string;
}

const CITY_LINKS = [
  { label: "Foto Wisuda Yogyakarta", href: "/foto-wisuda-jogja" },
  { label: "Foto Wisuda Solo", href: "/foto-wisuda-solo" },
  { label: "Foto Wisuda Semarang", href: "/foto-wisuda-semarang" },
];

export function CitySeoLanding({
  cityKey,
  cityDisplay,
  slug,
  headline,
  lead,
  heroImage,
  heroAlt,
}: CitySeoLandingProps) {
  const coverage = COVERAGE_BY_CITY[cityKey];
  const siteUrl = "https://kaviagraduation.pages.dev";

  const citySchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: `Jasa Fotografer & Foto Wisuda ${cityDisplay} - Kavia Graduation`,
    provider: {
      "@type": "ProfessionalService",
      name: "Kavia Graduation",
      url: siteUrl,
      sameAs: [VERIFIED_BRAND.instagram, VERIFIED_BRAND.tiktok],
    },
    areaServed: {
      "@type": "City",
      name: cityDisplay,
    },
    url: `${siteUrl}/${slug}`,
    offers: FALLBACK_PACKAGES.map((pkg) => ({
      "@type": "Offer",
      name: pkg.name,
      priceCurrency: "IDR",
      price: String(pkg.price_label.replace(/[^0-9]/g, "")),
      description: pkg.summary,
    })),
  };

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#1f2a44]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(citySchema) }}
      />

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#e8dcc8] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <KaviaApertureMark className="h-7 w-7 text-[#8f7435]" />
            <span className="font-display text-lg font-bold tracking-wide text-[#1f2a44]">
              KAVIA GRADUATION
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/#paket"
              className="hidden min-h-[40px] items-center rounded-xl border border-[#e8dcc8] px-3.5 text-xs font-semibold text-[#1f2a44] hover:border-[#c6a75e] sm:inline-flex"
            >
              Lihat Paket
            </Link>
            <Link
              href="/#reservasi"
              className="inline-flex min-h-[40px] items-center rounded-xl bg-[#1f2a44] px-4 text-xs font-semibold text-[#faf7f2] hover:bg-[#2a3859]"
            >
              Booking Jadwal
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-[#4e5b73]">
          <Link href="/" className="hover:underline">
            Beranda
          </Link>{" "}
          / <span className="font-semibold text-[#1f2a44]">Foto Wisuda {cityDisplay}</span>
        </nav>

        {/* Hero Block */}
        <section className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-[#e8dcc8] bg-white p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8f7435]">
              Jasa Fotografer Wisuda {cityDisplay} · Kavia Grads.
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-[#1f2a44] sm:text-4xl">
              {headline}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#4e5b73]">
              {lead}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/#reservasi"
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#1f2a44] px-6 text-sm font-semibold text-[#faf7f2] hover:bg-[#2a3859]"
              >
                Cek Slot &amp; Pesan Jadwal
              </Link>
              <Link
                href="/#portofolio"
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#e8dcc8] bg-[#faf7f2] px-6 text-sm font-semibold text-[#1f2a44] hover:border-[#c6a75e]"
              >
                Lihat Portofolio
              </Link>
            </div>
          </div>

          <div className="overflow-hidden lg:col-span-5">
            <img
              src={heroImage}
              alt={heroAlt}
              width={640}
              height={800}
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
        </section>

        {/* Pricelist Summary */}
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-[#1f2a44] sm:text-3xl">
            Paket &amp; Harga Foto Wisuda {cityDisplay}
          </h2>
          <p className="mt-2 text-sm text-[#4e5b73]">
            Semua paket sudah termasuk 60 menit unlimited shoot di 1 lokasi serta seluruh file asli dan file edit dikirim lewat Google Drive.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {FALLBACK_PACKAGES.map((pkg) => (
              <div
                key={pkg.slug}
                className="flex flex-col justify-between rounded-2xl border border-[#e8dcc8] bg-white p-5"
              >
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8f7435]">
                    {pkg.tier_code}
                  </p>
                  <h3 className="mt-2 text-lg font-bold text-[#1f2a44]">
                    {pkg.name}
                  </h3>
                  <p className="mt-1 whitespace-nowrap text-sm font-semibold text-[#8f7435]">
                    {pkg.price_label}
                  </p>
                  <ul className="mt-3 space-y-1.5 border-t border-[#e8dcc8] pt-3 text-xs text-[#4e5b73]">
                    {pkg.deliverables.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
                <Link
                  href="/#reservasi"
                  className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border border-[#1f2a44] text-xs font-semibold text-[#1f2a44] hover:bg-[#1f2a44] hover:text-[#faf7f2]"
                >
                  Pilih Paket
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Complete Campuses & Venues in City */}
        <section className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#e8dcc8] bg-white p-6">
            <h2 className="font-display text-2xl font-bold text-[#1f2a44]">
              Daftar Kampus yang Dilayani di {cityDisplay}
            </h2>
            <p className="mt-1 text-xs text-[#4e5b73]">
              Mencakup {coverage.campuses.length} kampus PTN, PTS, institut, dan politeknik di {cityDisplay}.
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-2 text-sm text-[#1f2a44] sm:grid-cols-2">
              {coverage.campuses.map((campus) => (
                <li key={campus} className="flex items-start gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#c6a75e]" />
                  <span>{campus}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#e8dcc8] bg-white p-6">
            <h2 className="font-display text-2xl font-bold text-[#1f2a44]">
              Rekomendasi Spot &amp; Venue Foto Wisuda {cityDisplay}
            </h2>
            <p className="mt-1 text-xs text-[#4e5b73]">
              {coverage.note}
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-2 text-sm text-[#1f2a44] sm:grid-cols-2">
              {coverage.venues.map((venue) => (
                <li key={venue} className="flex items-start gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1f2a44]" />
                  <span>{venue}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Internal Links to Other Service Cities */}
        <section className="mt-12 rounded-2xl border border-[#e8dcc8] bg-[#f3ece0] p-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#8f7435]">
            Area Layanan Kavia Graduation Lainnya
          </h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {CITY_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-[42px] items-center rounded-xl border border-[#e8dcc8] bg-white px-4 text-sm font-semibold text-[#1f2a44] hover:border-[#c6a75e]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/"
              className="inline-flex min-h-[42px] items-center rounded-xl bg-[#1f2a44] px-4 text-sm font-semibold text-[#faf7f2]"
            >
              Kembali ke Halaman Utama
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
