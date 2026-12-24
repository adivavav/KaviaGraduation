"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  API_BASE_URL,
  BOOKING_PROCESS_STEPS,
  COVERAGE_BY_CITY,
  FALLBACK_PACKAGES,
  FALLBACK_PORTFOLIO,
  OFFICIAL_ADDONS,
  TERMS_HIGHLIGHTS,
  VERIFIED_BRAND,
  type AddonItem,
  type BookingProcessStep,
  type BrandInfo,
  type CatalogResponse,
  type PackageItem,
  type PortfolioItem,
} from "@/lib/catalog";
import {
  CameraTierGlyph,
  KaviaApertureMark,
  MoonIcon,
  ServiceGlyph,
  SunIcon,
} from "@/components/BrandIcons";
import { AvailabilityPicker } from "@/components/AvailabilityPicker";
import { usePreferences } from "@/lib/preferences";

const NAV_ITEMS = [
  { labelId: "Beranda", labelEn: "Home", href: "#beranda" },
  { labelId: "Portofolio", labelEn: "Portfolio", href: "#portofolio" },
  { labelId: "Paket", labelEn: "Packages", href: "#paket" },
  { labelId: "Area & Venue", labelEn: "Areas & Venues", href: "#venue" },
  { labelId: "Reservasi", labelEn: "Booking", href: "#reservasi" },
];

const SERVICES: {
  id: string;
  glyph: "solo" | "campus" | "heritage" | "couple" | "group" | "video";
  titleId: string;
  titleEn: string;
  descId: string;
  descEn: string;
  filterCategory: string;
  sessionType: string;
  packageSlug: string;
}[] = [
  {
    id: "solo",
    glyph: "solo",
    titleId: "Foto Sendiri",
    titleEn: "Personal Portrait",
    descId: "Potret wisudawan perorangan dengan arahan pose",
    descEn: "Individual graduate portraits with pose guidance",
    filterCategory: "solo",
    sessionType: "Personal Packages",
    packageSlug: "personal-packages",
  },
  {
    id: "campus",
    glyph: "campus",
    titleId: "Foto di Kampus",
    titleEn: "Campus Outdoor",
    descId: "Foto langsung di area kampus Jogja, Solo, Semarang",
    descEn: "Outdoor campus landmark sessions in YK, Solo, Semarang",
    filterCategory: "campus",
    sessionType: "Personal Packages",
    packageSlug: "personal-packages",
  },
  {
    id: "heritage",
    glyph: "heritage",
    titleId: "Foto Keluarga",
    titleEn: "Family & Heritage",
    descId: "Foto bersama orang tua & keluarga di tempat klasik",
    descEn: "Family sessions at Rumah Pesik, Sekar Kedhaton, GalaRasa",
    filterCategory: "heritage",
    sessionType: "Family Packages",
    packageSlug: "family-packages",
  },
  {
    id: "couple",
    glyph: "couple",
    titleId: "Foto Berdua",
    titleEn: "Couple Session",
    descId: "Foto kelulusan berdua bersama pasangan atau sahabat",
    descEn: "Celebrate graduation together with a partner or best friend",
    filterCategory: "couple",
    sessionType: "Couple Packages",
    packageSlug: "couple-packages",
  },
  {
    id: "group",
    glyph: "group",
    titleId: "Foto Rombongan",
    titleEn: "Group Session",
    descId: "Foto ramai-ramai bersama 5 wisudawan satu angkatan",
    descEn: "Joyful group documentation for 5 graduates together",
    filterCategory: "group",
    sessionType: "Group Session",
    packageSlug: "group-session",
  },
  {
    id: "video",
    glyph: "video",
    titleId: "Pra / Pasca Wisuda",
    titleEn: "Pre/Post Grad",
    descId: "Sesi sebelum atau sesudah hari H dengan waktu santai",
    descEn: "Relaxed session scheduled before or after graduation day",
    filterCategory: "all",
    sessionType: "Pre/Post Graduation",
    packageSlug: "pre-post-graduation",
  },
];

const CATEGORY_TABS = [
  { key: "all", labelId: "Semua", labelEn: "All" },
  { key: "heritage", labelId: "Heritage", labelEn: "Heritage" },
  { key: "indoor", labelId: "Indoor", labelEn: "Indoor" },
  { key: "campus", labelId: "Kampus", labelEn: "Campus" },
  { key: "solo", labelId: "Solo", labelEn: "Solo" },
  { key: "couple", labelId: "Couple", labelEn: "Couple" },
  { key: "group", labelId: "Grup", labelEn: "Group" },
];

const SESSION_TYPES = [
  "Personal Packages",
  "Family Packages",
  "Couple Packages",
  "Group Session",
  "Pre/Post Graduation",
];

const CITIES = ["Yogyakarta", "Solo", "Semarang"];

export function KaviaExperience() {
  const { theme, toggleTheme, lang, setLang } = usePreferences();
  const isEn = lang === "en";
  const isDark = theme === "dark";

  const resolveImageSrc = (path: string) =>
    path.startsWith("/uploads/") ? `${API_BASE_URL}${path}` : path;

  const [brand, setBrand] = useState<BrandInfo>(VERIFIED_BRAND);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [packages, setPackages] = useState<PackageItem[]>(FALLBACK_PACKAGES);
  const [addons, setAddons] = useState<AddonItem[]>(OFFICIAL_ADDONS);
  const [bookingProcess, setBookingProcess] = useState<BookingProcessStep[]>(
    BOOKING_PROCESS_STEPS
  );
  const [termsSummary, setTermsSummary] = useState<string[]>(TERMS_HIGHLIGHTS);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [catalogStatus, setCatalogStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  // Mobile menu state (R-03, R-26, R-32)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeMobileSection, setActiveMobileSection] = useState<string>("#beranda");
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const portfolioSliderRef = useRef<HTMLDivElement>(null);
  const packagesSliderRef = useRef<HTMLDivElement>(null);
  const venueSliderRef = useRef<HTMLDivElement>(null);

  const scrollSlider = (
    ref: React.RefObject<HTMLDivElement | null>,
    dir: "prev" | "next"
  ) => {
    const el = ref.current;
    if (!el) return;
    const step = Math.round(el.clientWidth * 0.85);
    el.scrollBy({ left: dir === "next" ? step : -step, behavior: "smooth" });
  };

  const scrollPortfolioSlide = (dir: "prev" | "next") =>
    scrollSlider(portfolioSliderRef, dir);

  // Lightbox modal state (R-26, R-32)
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(
    null
  );

  // City coverage tab state
  const [selectedCity, setSelectedCity] = useState<string>("Yogyakarta");

  // Booking form state (connected to Laravel POST /api/v1/bookings + live availability)
  const [availabilityRefreshKey, setAvailabilityRefreshKey] = useState(0);
  const [bookingForm, setBookingForm] = useState({
    full_name: "",
    email: "",
    whatsapp: "",
    city: "Yogyakarta",
    campus: "",
    session_type: "Personal Packages",
    package_slug: "personal-packages",
    preferred_date: "",
    time_slot: "",
    notes: "",
  });
  const [bookingState, setBookingState] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [bookingFeedback, setBookingFeedback] = useState<string>("");
  const [bookingRefCode, setBookingRefCode] = useState<string>("");
  const [bookingFieldErrors, setBookingFieldErrors] = useState<
    Record<string, string>
  >({});

  const loadCatalog = useCallback(async (category: string) => {
    setCatalogStatus("loading");
    setApiNotice(null);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(
        `${API_BASE_URL}/api/v1/catalog?category=${encodeURIComponent(category)}`,
        {
          headers: { Accept: "application/json" },
          signal: controller.signal,
        }
      );
      clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data: CatalogResponse = await res.json();
      setBrand(data.brand);
      setPortfolio(data.portfolio);
      setPackages(data.packages);
      if (data.addons && data.addons.length > 0) {
        setAddons(data.addons);
      }
      if (data.booking_process && data.booking_process.length > 0) {
        setBookingProcess(data.booking_process);
      }
      if (data.terms_summary && data.terms_summary.length > 0) {
        setTermsSummary(data.terms_summary);
      }
      setCatalogStatus("ready");
    } catch {
      // Graceful fallback to verified local catalog data when Laravel dev server is offline
      const filtered =
        category === "all"
          ? FALLBACK_PORTFOLIO
          : FALLBACK_PORTFOLIO.filter((item) => item.category === category);
      setPortfolio(filtered);
      setPackages(FALLBACK_PACKAGES);
      setCatalogStatus("ready");
      setApiNotice(
        "Menampilkan katalog lokal tersimpan. Jalankan server Laravel di port 8000 untuk sinkronisasi database langsung."
      );
    }
  }, []);

  useEffect(() => {
    loadCatalog(activeCategory);
  }, [activeCategory, loadCatalog]);

  // Escape key closes mobile drawer or lightbox modal (R-26, R-32)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedPhotoIndex !== null) {
          setSelectedPhotoIndex(null);
        } else if (mobileMenuOpen) {
          setMobileMenuOpen(false);
          menuButtonRef.current?.focus();
        }
      } else if (selectedPhotoIndex !== null && portfolio.length > 0) {
        if (e.key === "ArrowRight") {
          setSelectedPhotoIndex((prev) =>
            prev === null ? null : (prev + 1) % portfolio.length
          );
        } else if (e.key === "ArrowLeft") {
          setSelectedPhotoIndex((prev) =>
            prev === null
              ? null
              : (prev - 1 + portfolio.length) % portfolio.length
          );
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen, selectedPhotoIndex, portfolio.length]);

  const handleSelectPackage = (pkgSlug: string, sessionType?: string) => {
    setBookingForm((prev) => ({
      ...prev,
      package_slug: pkgSlug,
      session_type: sessionType || prev.session_type,
    }));
    const target = document.getElementById("reservasi");
    target?.scrollIntoView({ behavior: "smooth" });
  };

  const handleServiceClick = (
    filterCategory: string,
    sessionType: string,
    packageSlug: string
  ) => {
    setActiveCategory(filterCategory);
    setBookingForm((prev) => ({
      ...prev,
      session_type: sessionType,
      package_slug: packageSlug,
    }));
    const target = document.getElementById("portofolio");
    target?.scrollIntoView({ behavior: "smooth" });
  };

  const focusFirstBookingError = (errors: Record<string, string>) => {
    const fieldOrder = [
      "full_name",
      "whatsapp",
      "email",
      "city",
      "campus",
      "session_type",
      "package_slug",
      "preferred_date",
      "time_slot",
    ];
    const firstKey = fieldOrder.find((key) => Boolean(errors[key]));
    if (!firstKey) return;

    const elementId =
      firstKey === "preferred_date" || firstKey === "time_slot"
        ? "availability-section"
        : firstKey;
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) {
        el.focus({ preventScroll: true });
      }
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBookingFieldErrors({});
    setBookingFeedback("");
    setBookingRefCode("");

    // Client-side pre-validation before hitting Laravel
    const errors: Record<string, string> = {};
    if (bookingForm.full_name.trim().length < 2) {
      errors.full_name = "Nama lengkap minimal 2 karakter.";
    }
    if (!bookingForm.email.includes("@")) {
      errors.email = "Masukkan alamat email yang valid.";
    }
    if (!/^(\+62|62|0)[0-9]{8,14}$/.test(bookingForm.whatsapp.replace(/[^0-9+]/g, ""))) {
      errors.whatsapp = "Gunakan nomor WhatsApp Indonesia (contoh: 081234567890).";
    }
    if (bookingForm.campus.trim().length < 2) {
      errors.campus = "Sebutkan nama kampus atau venue pilihan Anda.";
    }
    if (!bookingForm.preferred_date) {
      errors.preferred_date = "Pilih rencana tanggal sesi wisuda dari kalender.";
    }
    if (!bookingForm.time_slot) {
      errors.time_slot = "Pilih slot waktu yang masih tersedia.";
    }

    if (Object.keys(errors).length > 0) {
      setBookingFieldErrors(errors);
      setBookingState("error");
      setBookingFeedback(
        "Lengkapi atau perbaiki kolom formulir yang ditandai pada bagian atas formulir:"
      );
      focusFirstBookingError(errors);
      return;
    }

    setBookingState("submitting");
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(bookingForm),
      });

      const payload = await res.json();

      if (res.status === 422 && payload.errors) {
        const mapped: Record<string, string> = {};
        for (const [key, msgs] of Object.entries(payload.errors)) {
          mapped[key] = Array.isArray(msgs) ? String(msgs[0]) : String(msgs);
        }
        setBookingFieldErrors(mapped);
        setBookingState("error");
        setBookingFeedback(
          "Beberapa data belum sesuai format yang diminta. Periksa kolom berikut:"
        );
        focusFirstBookingError(mapped);
        return;
      }

      if (res.status === 409) {
        setBookingState("error");
        setBookingFeedback(
          payload.message ||
            "Slot pada tanggal dan waktu tersebut sudah terisi. Jadwal telah diperbarui, silakan pilih slot lain."
        );
        setBookingForm((prev) => ({ ...prev, time_slot: "" }));
        setAvailabilityRefreshKey((k) => k + 1);
        return;
      }

      if (res.status === 429) {
        setBookingState("error");
        setBookingFeedback(
          "Terlalu banyak percobaan pengiriman dalam satu menit. Silakan coba lagi sebentar lagi."
        );
        return;
      }

      if (!res.ok) {
        throw new Error("Request failed");
      }

      setBookingState("success");
      setBookingRefCode(payload.booking?.reference_code || "");
      setBookingFeedback(
        payload.message || "Permintaan reservasi Anda berhasil disimpan."
      );
      setBookingForm((prev) => ({
        ...prev,
        full_name: "",
        email: "",
        whatsapp: "",
        campus: "",
        preferred_date: "",
        time_slot: "",
        notes: "",
      }));
      setAvailabilityRefreshKey((k) => k + 1);
    } catch {
      setBookingState("error");
      setBookingFeedback(
        "Server backend Laravel belum merespons. Pastikan API berjalan di port 8000 lalu coba kirim ulang formulir reservasi."
      );
    }
  };

  const activePhoto =
    selectedPhotoIndex !== null ? portfolio[selectedPhotoIndex] : null;
  const cityDetails = COVERAGE_BY_CITY[selectedCity];

  return (
    <div className="min-h-screen bg-[#f7f3ec] text-[#181614]">
      {/* Top Utility Bar (Desktop & Tablet) */}
      <div className="theme-topbar hidden border-b text-xs md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-2.5">
          <span>Yogyakarta (YK) · Solo (SOC) · Semarang (SMG)</span>
          <span className={`font-display text-sm italic ${isDark ? "text-[#d4ae82]" : "text-[#7a5329]"}`}>
            {brand.tagline}
          </span>
          <div className="flex items-center gap-5">
            <a
              href={brand.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:underline"
            >
              IG {brand.instagram_handle}
            </a>
            <a
              href={brand.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:underline"
            >
              TikTok {brand.tiktok_handle}
            </a>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header
        className="theme-header sticky top-0 z-40 border-b"
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a
            href="#beranda"
            className="flex min-h-[44px] items-center gap-3"
          >
            <KaviaApertureMark className={`h-8 w-8 ${isDark ? "text-[#d4ae82]" : "text-[#7a5329]"}`} />
            <span className="flex flex-col leading-none">
              <span className="font-display text-xl font-semibold tracking-wide">
                KAVIA
              </span>
              <span className={`text-[11px] tracking-[0.2em] ${isDark ? "text-[#d4ae82]" : "text-[#7a5329]"}`}>
                GRADUATION
              </span>
            </span>
          </a>

          <nav
            aria-label={isEn ? "Main navigation" : "Navigasi utama"}
            className="hidden items-center gap-6 lg:flex"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`min-h-[44px] inline-flex items-center text-sm font-medium transition-colors ${
                  isDark
                    ? "text-[#c9c2b8] hover:text-[#f7f3ec]"
                    : "text-[#4f4941] hover:text-[#181614]"
                }`}
              >
                {isEn ? item.labelEn : item.labelId}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Explicit [ID | EN] Segmented Language Switcher */}
            <div
              role="group"
              aria-label={isEn ? "Language switcher" : "Pilihan bahasa"}
              className={`inline-flex min-h-[36px] items-center rounded-xl border p-0.5 text-[11px] font-semibold sm:min-h-[40px] sm:text-xs ${
                isDark
                  ? "border-[#38496e] bg-[#24314f]"
                  : "border-[#e8dcc8] bg-[#faf7f2]"
              }`}
            >
              <button
                type="button"
                aria-pressed={!isEn}
                onClick={() => setLang("id")}
                className={`min-h-[30px] rounded-lg px-2 transition-colors sm:min-h-[34px] sm:px-2.5 ${
                  !isEn
                    ? isDark
                      ? "bg-[#c6a75e] text-[#1f2a44]"
                      : "bg-[#1f2a44] text-[#faf7f2]"
                    : isDark
                      ? "text-[#c8d1e0] hover:text-[#f6f1e7]"
                      : "text-[#4e5b73] hover:text-[#1f2a44]"
                }`}
              >
                ID
              </button>
              <button
                type="button"
                aria-pressed={isEn}
                onClick={() => setLang("en")}
                className={`min-h-[30px] rounded-lg px-2 transition-colors sm:min-h-[34px] sm:px-2.5 ${
                  isEn
                    ? isDark
                      ? "bg-[#c6a75e] text-[#1f2a44]"
                      : "bg-[#1f2a44] text-[#faf7f2]"
                    : isDark
                      ? "text-[#c8d1e0] hover:text-[#f6f1e7]"
                      : "text-[#4e5b73] hover:text-[#1f2a44]"
                }`}
              >
                EN
              </button>
            </div>

            {/* Theme Toggle with clear Sun/Moon visual icon */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? (isEn ? "Switch to light theme" : "Ganti ke tema terang") : (isEn ? "Switch to dark theme" : "Ganti ke tema gelap")}
              className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold transition-colors sm:min-h-[40px] sm:gap-1.5 sm:px-3 sm:text-xs ${
                isDark
                  ? "border-[#c6a75e]/60 bg-[#24314f] text-[#c6a75e] hover:border-[#c6a75e]"
                  : "border-[#e8dcc8] bg-[#f3ece0] text-[#1f2a44] hover:border-[#c6a75e]"
              }`}
            >
              {isDark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
              <span className="hidden sm:inline">
                {isDark
                  ? isEn ? "Light" : "Terang"
                  : isEn ? "Dark" : "Gelap"}
              </span>
            </button>

            <a
              href="#reservasi"
              className={`hidden min-h-[42px] items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition-colors sm:inline-flex ${
                isDark
                  ? "bg-[#c6a75e] text-[#1f2a44] hover:bg-[#d4b874]"
                  : "bg-[#1f2a44] text-[#faf7f2] hover:bg-[#2a3859]"
              }`}
            >
              {isEn ? "Book Session" : "Booking Sesi"}
            </a>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className={`inline-flex min-h-[36px] items-center justify-center rounded-xl border px-3 text-xs font-semibold transition-colors lg:hidden ${
                isDark
                  ? "border-[#38496e] text-[#f6f1e7] hover:border-[#c6a75e]"
                  : "border-[#e8dcc8] text-[#1f2a44] hover:border-[#c6a75e]"
              }`}
            >
              <span>{mobileMenuOpen ? (isEn ? "Close" : "Tutup") : "Menu"}</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label={isEn ? "Mobile navigation" : "Navigasi seluler"}
            className={`border-t px-4 py-4 lg:hidden ${
              isDark
                ? "border-[#2a2621] bg-[#161411] text-[#f7f3ec]"
                : "border-[#e4ddd3] bg-white text-[#181614]"
            }`}
          >
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-[44px] items-center rounded-xl px-3 text-base font-medium ${
                      isDark ? "hover:bg-[#23201b]" : "hover:bg-[#f3ede4]"
                    }`}
                  >
                    {isEn ? item.labelEn : item.labelId}
                  </a>
                </li>
              ))}
            </ul>
            <div className={`mt-4 flex flex-col gap-2 border-t pt-4 ${isDark ? "border-[#2a2621]" : "border-[#e4ddd3]"}`}>
              <a
                href="#reservasi"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex min-h-[44px] items-center justify-center rounded-xl px-4 text-sm font-semibold ${
                  isDark ? "bg-[#d4ae82] text-[#11100e]" : "bg-[#181614] text-[#f7f3ec]"
                }`}
              >
                {isEn ? "Book Graduation Session" : "Booking Sesi Wisuda"}
              </a>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content">
        {/* Hero Section (Full-bleed Dark Editorial with real Kavia photo) */}
        <section
          id="beranda"
          className="relative overflow-hidden bg-[#11100e] text-[#f7f3ec]"
        >
          <div className="absolute inset-0">
            <img
              src="/images/kavia/tt-sekar-kedhaton.jpg"
              alt="Sesi foto wisuda editorial oleh Kavia Graduation di Yogyakarta"
              width={1600}
              height={1067}
              fetchPriority="high"
              className="h-full w-full object-cover object-center opacity-55"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#11100e] via-[#11100e]/85 to-[#11100e]/35"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#11100e] to-transparent"
            />
          </div>

          <div className="relative mx-auto flex max-w-7xl flex-col justify-between gap-10 px-4 pb-24 pt-16 sm:px-6 md:flex-row md:items-end md:pb-32 md:pt-24 lg:pt-28">
            <div className="max-w-xl">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#d4ae82]">
                Timeless · Elegant · Meaningful
              </p>
              <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-[#f7f3ec] sm:text-5xl">
                {isEn ? "Capture Your Graduation Story." : "Abadikan Momen Wisuda."}
              </h1>
              <p className="mt-3 text-xl font-medium text-[#e8dcc8] sm:text-2xl">
                Where Moments Become Memories
              </p>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-[#d7d1c8]">
                {isEn
                  ? "Editorial graduation photography and video for graduates in Yogyakarta, Solo, and Semarang. From campus landmarks to timeless heritage spaces."
                  : "Layanan foto dan video wisuda bergaya editorial untuk lulusan di Yogyakarta, Solo, dan Semarang. Dari landmark kampus hingga ruang heritage klasik, setiap bingkai dirancang tetap berkesan bertahun-tahun ke depan."}
              </p>

              <div className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <a
                  href="#reservasi"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#c6a75e] px-5 py-2.5 text-sm font-bold text-[#1f2a44] transition-colors hover:bg-[#d4b874] sm:px-6"
                >
                  {isEn ? "Book Your Slot" : "Pesan Jadwal Foto"}
                </a>
                <a
                  href="#paket"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#e8dcc8]/75 bg-[#1f2a44]/75 px-5 py-2.5 text-sm font-semibold text-[#f6f1e7] transition-colors hover:border-[#c6a75e] hover:text-[#c6a75e] sm:px-6"
                >
                  {isEn ? "See Packages & Prices" : "Lihat Paket & Harga"}
                </a>
              </div>

              {/* Simple 3-Step Quick Guide for Everyday Users / Mobile */}
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-[#e8dcc8]/25 bg-[#1f2a44]/75 p-2.5 text-center sm:hidden">
                <a href="#portofolio" className="rounded-xl px-1.5 py-2 active:bg-[#2a3859]">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#c6a75e] text-[11px] font-bold text-[#1f2a44]">
                    1
                  </span>
                  <span className="mt-1 block text-[11px] font-semibold leading-tight text-[#f6f1e7]">
                    {isEn ? "See Photos" : "Lihat Foto"}
                  </span>
                </a>
                <a href="#paket" className="rounded-xl px-1.5 py-2 active:bg-[#2a3859]">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#c6a75e] text-[11px] font-bold text-[#1f2a44]">
                    2
                  </span>
                  <span className="mt-1 block text-[11px] font-semibold leading-tight text-[#f6f1e7]">
                    {isEn ? "Pick Price" : "Pilih Harga"}
                  </span>
                </a>
                <a href="#reservasi" className="rounded-xl px-1.5 py-2 active:bg-[#2a3859]">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#c6a75e] text-[11px] font-bold text-[#1f2a44]">
                    3
                  </span>
                  <span className="mt-1 block text-[11px] font-semibold leading-tight text-[#f6f1e7]">
                    {isEn ? "Book Date" : "Isi Jadwal"}
                  </span>
                </a>
              </div>
            </div>

            {/* Verified Service Coverage Emblem */}
            <div className="self-start rounded-2xl border border-[#3a342c] bg-[#11100e]/85 px-6 py-5 text-left md:self-end md:text-right">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#d4ae82]">
                {isEn ? "Official Coverage" : "Area Layanan Resmi"}
              </p>
              <p className="mt-1 font-display text-2xl font-semibold text-[#f7f3ec]">
                YK · SOC · SMG
              </p>
              <p className="mt-1 text-xs text-[#b9b2a8]">
                {isEn ? "Graduation Photo & Video" : "Foto & Video Wisuda"}
              </p>
            </div>
          </div>
        </section>

        {/* 6-Pillar Services Strip (Overlapping Dark Band matching reference) */}
        <section
          id="layanan"
          aria-labelledby="heading-layanan"
          className="relative z-10 mx-auto -mt-12 max-w-7xl px-4 sm:px-6"
        >
          <h2 id="heading-layanan" className="sr-only">
            Jenis Layanan Foto dan Video Wisuda Kavia Graduation
          </h2>
          <div
            className={`theme-band-surface grid grid-cols-2 overflow-hidden rounded-2xl border sm:grid-cols-3 lg:grid-cols-6 ${
              isDark
                ? "divide-x divide-y divide-[#38496e] lg:divide-y-0"
                : "divide-x divide-y divide-[#e8dcc8] lg:divide-y-0"
            }`}
          >
            {SERVICES.map((srv) => (
              <button
                key={srv.id}
                type="button"
                onClick={() =>
                  handleServiceClick(
                    srv.filterCategory,
                    srv.sessionType,
                    srv.packageSlug
                  )
                }
                className={`group flex min-h-[96px] flex-col items-center justify-center px-3 py-4 text-center transition-colors sm:min-h-[116px] sm:px-4 sm:py-5 ${
                  isDark ? "hover:bg-[#2d3c5e]" : "hover:bg-[#faf7f2]"
                }`}
              >
                <ServiceGlyph
                  type={srv.glyph}
                  className="theme-band-accent h-6 w-6 transition-transform group-hover:-translate-y-0.5"
                />
                <span className="mt-2.5 text-xs font-bold tracking-wide sm:mt-3 sm:uppercase sm:tracking-[0.12em]">
                  {isEn ? srv.titleEn : srv.titleId}
                </span>
                <span className="theme-band-muted mt-1 text-xs leading-relaxed">
                  {isEn ? srv.descEn : srv.descId}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Portfolio Showcase Section (Warm Heritage Ivory Ground) */}
        <section
          id="portofolio"
          aria-labelledby="heading-portofolio"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a5329]">
                Portofolio Kavia Graduation
              </p>
              <h2
                id="heading-portofolio"
                className="mt-2 font-display text-3xl font-semibold text-[#181614] sm:text-4xl"
              >
                {isEn ? "Graduation Moments We Captured" : "Momen Wisuda yang Kami Abadikan"}
              </h2>
            </div>
            <a
              href={brand.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#7a5329] underline-offset-4 hover:underline"
            >
              {isEn
                ? `See full gallery on Instagram ${brand.instagram_handle}`
                : `Lihat galeri lengkap di Instagram ${brand.instagram_handle}`}
            </a>
          </div>

          {/* Category Filter Tabs (compact pills on mobile) */}
          <div
            role="group"
            aria-label={isEn ? "Portfolio category filter" : "Filter kategori portofolio"}
            className="mt-6 flex flex-wrap gap-2"
          >
            {CATEGORY_TABS.map((tab) => {
              const isActive = activeCategory === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveCategory(tab.key)}
                  className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors sm:min-h-[42px] sm:px-4 sm:text-sm ${
                    isActive
                      ? "border-[#181614] bg-[#181614] text-[#f7f3ec]"
                      : "border-[#cfc6b8] bg-white text-[#181614] hover:border-[#7a5329]"
                  }`}
                >
                  {isEn ? tab.labelEn : tab.labelId}
                </button>
              );
            })}
          </div>

          {apiNotice && (
            <p className="mt-4 rounded-xl border border-[#d8cbb8] bg-[#efe9df] px-4 py-2.5 text-xs text-[#524c44]">
              {apiNotice}
            </p>
          )}

          {/* UI States: Loading, Error, Empty, Ready (R-27) */}
          {catalogStatus === "loading" && (
            <div
              role="status"
              aria-live="polite"
              className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              <span className="sr-only">Memuat galeri portofolio Kavia Graduation...</span>
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="aspect-[4/5] animate-pulse bg-[#e5ddd0]"
                />
              ))}
            </div>
          )}

          {catalogStatus === "error" && (
            <div className="mt-8 rounded-2xl border border-[#b45309] bg-white p-8 text-center">
              <p className="text-base font-semibold text-[#181614]">
                Gagal memuat galeri portofolio.
              </p>
              <p className="mt-1 text-sm text-[#524c44]">
                Periksa koneksi Anda lalu coba muat ulang katalog.
              </p>
              <button
                type="button"
                onClick={() => loadCatalog(activeCategory)}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-[#181614] px-5 text-sm font-semibold text-[#f7f3ec]"
              >
                Muat Ulang Galeri
              </button>
            </div>
          )}

          {catalogStatus === "ready" && portfolio.length === 0 && (
            <div className="mt-8 rounded-2xl border border-[#ded6ca] bg-white p-8 text-center">
              <p className="text-base font-semibold text-[#181614]">
                Belum ada foto di kategori ini.
              </p>
              <p className="mt-1 text-sm text-[#524c44]">
                Pilih kategori lain atau tampilkan semua karya Kavia Graduation.
              </p>
              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-[#181614] px-5 text-sm font-semibold text-[#f7f3ec]"
              >
                Tampilkan Semua Foto
              </button>
            </div>
          )}

          {catalogStatus === "ready" && portfolio.length > 0 && (
            <div className="mt-6 sm:mt-8">
              {/* Mobile Swipe Controls (visible only on < sm) */}
              <div className="mb-3 flex items-center justify-between gap-2 sm:hidden">
                <p className="text-xs font-medium text-[#524c44]">
                  {isEn ? "Swipe or tap Next to see photos" : "Geser atau tekan Lanjut untuk foto lain"}
                </p>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollPortfolioSlide("prev")}
                    aria-label={isEn ? "Previous photo" : "Foto sebelumnya"}
                    className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-[#cfc6b8] bg-white px-2.5 text-xs font-semibold text-[#1f2a44]"
                  >
                    &larr; {isEn ? "Prev" : "Kiri"}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollPortfolioSlide("next")}
                    aria-label={isEn ? "Next photo" : "Foto berikutnya"}
                    className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-[#cfc6b8] bg-white px-2.5 text-xs font-semibold text-[#1f2a44]"
                  >
                    {isEn ? "Next" : "Lanjut"} &rarr;
                  </button>
                </div>
              </div>

              <div
                ref={portfolioSliderRef}
                className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-3"
              >
                {portfolio.map((item, idx) => (
                  <article
                    key={item.slug}
                    className="group relative w-[82vw] max-w-[320px] shrink-0 snap-center overflow-hidden bg-[#181614] sm:w-auto sm:max-w-none"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedPhotoIndex(idx)}
                      aria-label={`Buka detail foto ${item.title} di ${item.venue}`}
                      className="block w-full text-left"
                    >
                      <div className="aspect-[4/5] w-full overflow-hidden">
                        <img
                          src={resolveImageSrc(item.image_path)}
                          alt={item.alt_text}
                          width={640}
                          height={800}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#11100e]/95 via-[#11100e]/65 to-transparent"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-4 text-[#f7f3ec] sm:p-5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d4ae82]">
                          {item.city} · {item.category}
                        </p>
                        <h3 className="mt-1 font-display text-xl font-semibold text-[#f7f3ec] sm:text-2xl">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#d7d1c8]">
                          {item.campus} · {item.venue}
                        </p>
                      </div>
                    </button>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Packages Banner Section (Distinct Light & Dark Surface) */}
        <section
          id="paket"
          aria-labelledby="heading-paket"
          className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 md:pb-24"
        >
          <div className="theme-package-shell relative overflow-hidden rounded-2xl">
            <div className="relative p-5 sm:p-10 lg:p-12">
              <div
                className={`flex flex-col justify-between gap-4 border-b pb-6 sm:gap-6 sm:pb-8 lg:flex-row lg:items-end ${
                  isDark ? "border-[#2a2621]" : "border-[#dfd7cc]"
                }`}
              >
                <div className="max-w-2xl">
                  <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${isDark ? "text-[#d4ae82]" : "text-[#7a5329]"}`}>
                    Pricelist Resmi Kavia Grads.
                  </p>
                  <h2
                    id="heading-paket"
                    className="mt-2 font-display text-2xl font-semibold leading-tight sm:text-4xl"
                  >
                    {isEn ? "Graduation Photo Packages" : "Pilihan Paket Foto Wisuda"}
                  </h2>
                  <p className={`mt-2 text-sm leading-relaxed ${isDark ? "text-[#b9b2a8]" : "text-[#4f4941]"}`}>
                    {isEn
                      ? "Every package includes 60 minutes unlimited shoot at 1 location, plus all original & edited files delivered via Google Drive."
                      : "Semua paket sudah termasuk 60 menit unlimited shoot di 1 lokasi serta seluruh file asli dan file edit dikirim melalui Google Drive."}
                  </p>
                </div>
                <a
                  href="#reservasi"
                  className={`inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-xl px-5 py-2 text-xs font-semibold transition-colors sm:min-h-[46px] sm:px-6 sm:py-2.5 sm:text-sm ${
                    isDark
                      ? "bg-[#c6a75e] text-[#1f2a44] hover:bg-[#d4b874]"
                      : "bg-[#1f2a44] text-[#faf7f2] hover:bg-[#2a3859]"
                  }`}
                >
                  {isEn ? "Book Schedule Now" : "Booking Jadwal Sekarang"}
                </a>
              </div>

              {/* Mobile Swipe Controls for Packages (visible only on < sm) */}
              <div className="mt-5 mb-3 flex items-center justify-between gap-2 sm:hidden">
                <p className={`text-xs font-medium ${isDark ? "text-[#c8d1e0]" : "text-[#4e5b73]"}`}>
                  {isEn ? "Swipe or tap Next (5 packages)" : "Geser atau tekan Lanjut (5 paket)"}
                </p>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollSlider(packagesSliderRef, "prev")}
                    aria-label={isEn ? "Previous package" : "Paket sebelumnya"}
                    className={`inline-flex min-h-[34px] items-center justify-center rounded-lg border px-2.5 text-xs font-semibold ${
                      isDark
                        ? "border-[#38496e] bg-[#24314f] text-[#f6f1e7]"
                        : "border-[#cfc6b8] bg-white text-[#1f2a44]"
                    }`}
                  >
                    &larr; {isEn ? "Prev" : "Kiri"}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollSlider(packagesSliderRef, "next")}
                    aria-label={isEn ? "Next package" : "Paket berikutnya"}
                    className={`inline-flex min-h-[34px] items-center justify-center rounded-lg border px-2.5 text-xs font-semibold ${
                      isDark
                        ? "border-[#38496e] bg-[#24314f] text-[#f6f1e7]"
                        : "border-[#cfc6b8] bg-white text-[#1f2a44]"
                    }`}
                  >
                    {isEn ? "Next" : "Lanjut"} &rarr;
                  </button>
                </div>
              </div>

              <div
                ref={packagesSliderRef}
                className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 sm:mt-8 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 lg:grid-cols-5"
              >
                {packages.map((pkg) => (
                  <div
                    key={pkg.slug}
                    className="theme-package-card group flex w-[78vw] max-w-[285px] shrink-0 snap-center flex-col justify-between rounded-2xl border p-4 transition-all duration-200 sm:w-auto sm:max-w-none sm:p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <CameraTierGlyph className={`h-5 w-5 shrink-0 ${isDark ? "text-[#d4ae82]" : "text-[#7a5329]"}`} />
                        <span className={`text-[10px] font-semibold uppercase tracking-[0.12em] ${isDark ? "text-[#d4ae82]" : "text-[#7a5329]"}`}>
                          {pkg.tier_code}
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-xl font-semibold leading-snug sm:mt-3.5 sm:text-2xl">
                        {pkg.name}
                      </h3>
                      <p className={`mt-1.5 text-base font-semibold sm:mt-2 ${isDark ? "text-[#d4ae82]" : "text-[#7a5329]"}`}>
                        {pkg.price_label}
                      </p>
                      <ul
                        className={`mt-3.5 space-y-2 border-t pt-3.5 text-xs sm:mt-4 sm:space-y-2.5 sm:pt-4 sm:text-sm ${
                          isDark
                            ? "border-[#2a2621] text-[#d7d1c8]"
                            : "border-[#ede6dc] text-[#4f4941]"
                        }`}
                      >
                        {pkg.deliverables.map((line) => (
                          <li key={line} className="flex items-start gap-2">
                            <span
                              aria-hidden="true"
                              className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                isDark ? "bg-[#d4ae82]" : "bg-[#7a5329]"
                              }`}
                            />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className={`mt-4 border-t pt-3.5 sm:mt-5 sm:pt-4 ${isDark ? "border-[#2a2621]" : "border-[#ede6dc]"}`}>
                      <button
                        type="button"
                        onClick={() => handleSelectPackage(pkg.slug, pkg.name)}
                        className={`inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border px-3 text-xs font-semibold uppercase tracking-[0.1em] transition-colors sm:min-h-[44px] ${
                          isDark
                            ? "border-[#c6a75e] text-[#f6f1e7] group-hover:bg-[#c6a75e] group-hover:text-[#1f2a44]"
                            : "border-[#1f2a44] text-[#1f2a44] group-hover:bg-[#1f2a44] group-hover:text-[#faf7f2]"
                        }`}
                      >
                        {isEn ? "Select Package" : "Pilih Paket Ini"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Official Additional Options / Add-ons Strip */}
              <div
                className={`mt-8 rounded-2xl border p-5 ${
                  isDark
                    ? "border-[#38496e] bg-[#1b253c]"
                    : "border-[#e8dcc8] bg-white"
                }`}
              >
                <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${isDark ? "text-[#c6a75e]" : "text-[#8f7435]"}`}>
                  {isEn ? "Additional Options (Add-on)" : "Pilihan Tambahan (Add-on)"}
                </p>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {addons.map((addon) => (
                    <div
                      key={addon.id}
                      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3.5 ${
                        isDark
                          ? "border-[#38496e] bg-[#24314f]"
                          : "border-[#e8dcc8] bg-[#faf7f2]"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold">
                          {addon.name}
                        </p>
                        <p className={`mt-0.5 text-xs ${isDark ? "text-[#b9b2a8]" : "text-[#4f4941]"}`}>
                          {addon.note}
                        </p>
                      </div>
                      <span className={`shrink-0 text-sm font-semibold ${isDark ? "text-[#d4ae82]" : "text-[#7a5329]"}`}>
                        {addon.price_label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Verified Campuses & Heritage Venues Section (Honest Social Proof replacing fake reviews - R-18) */}
        <section
          id="venue"
          aria-labelledby="heading-venue"
          className="border-y border-[#e3dcd0] bg-[#efe9df] py-16 md:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a5329]">
                Jangkauan Kampus &amp; Venue Heritage
              </p>
              <h2
                id="heading-venue"
                className="mt-2 font-display text-3xl font-semibold text-[#181614] sm:text-4xl"
              >
                {isEn
                  ? "Session Locations in Yogyakarta, Solo & Semarang"
                  : "Lokasi Sesi di Yogyakarta, Solo, dan Semarang"}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#524c44]">
                {isEn
                  ? "We cover all universities, colleges, and iconic heritage or outdoor spots across Yogyakarta, Solo, and Semarang."
                  : "Daftar kampus dan spot heritage di bawah merangkum area liputan yang secara rutin didokumentasikan oleh Kavia Graduation."}
              </p>
            </div>

            <div
              role="tablist"
              aria-label={isEn ? "Select service city" : "Pilih kota layanan"}
              className="mt-6 flex flex-wrap gap-2 sm:mt-8 sm:gap-3"
            >
              {CITIES.map((city) => {
                const active = selectedCity === city;
                return (
                  <button
                    key={city}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setSelectedCity(city)}
                    className={`min-h-[38px] rounded-xl border px-4 text-xs font-semibold transition-colors sm:min-h-[44px] sm:px-5 sm:text-sm ${
                      active
                        ? "border-[#181614] bg-[#181614] text-[#f7f3ec]"
                        : "border-[#cfc6b8] bg-white text-[#181614] hover:border-[#7a5329]"
                    }`}
                  >
                    {city}
                  </button>
                );
              })}
            </div>

            {/* Mobile Swipe Controls for Campuses & Venues (visible only on < md) */}
            <div className="mt-5 mb-3 flex items-center justify-between gap-2 md:hidden">
              <p className="text-xs font-medium text-[#524c44]">
                {isEn ? "Tap to switch Campuses / Spots" : "Tekan untuk ganti Kampus / Spot Foto"}
              </p>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollSlider(venueSliderRef, "prev")}
                  aria-label={isEn ? "Previous venue list" : "Daftar lokasi sebelumnya"}
                  className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-[#cfc6b8] bg-white px-2.5 text-xs font-semibold text-[#1f2a44]"
                >
                  &larr; {isEn ? "Campus" : "Kampus"}
                </button>
                <button
                  type="button"
                  onClick={() => scrollSlider(venueSliderRef, "next")}
                  aria-label={isEn ? "Next venue list" : "Daftar lokasi berikutnya"}
                  className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-[#cfc6b8] bg-white px-2.5 text-xs font-semibold text-[#1f2a44]"
                >
                  {isEn ? "Spots" : "Spot"} &rarr;
                </button>
              </div>
            </div>

            <div
              ref={venueSliderRef}
              className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:mt-8 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:pb-0"
            >
              <div className="flex w-[86vw] max-w-[340px] shrink-0 snap-center flex-col justify-between rounded-2xl border border-[#ded6ca] bg-white p-5 md:w-auto md:max-w-none md:p-6">
                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-display text-xl font-semibold text-[#181614] sm:text-2xl">
                      Kampus di {selectedCity}
                    </h3>
                    <span className="shrink-0 text-xs font-semibold text-[#7a5329]">
                      {cityDetails.campuses.length} kampus
                    </span>
                  </div>
                  <ul className="mt-3.5 grid max-h-[260px] grid-cols-1 gap-x-4 gap-y-2 overflow-y-auto pr-2 sm:mt-4 sm:max-h-[380px] sm:grid-cols-2 sm:gap-y-2.5">
                    {cityDetails.campuses.map((campus) => (
                      <li
                        key={campus}
                        className="flex items-start gap-2 text-sm text-[#181614]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7a5329]"
                        />
                        <span>{campus}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="mt-4 border-t border-[#ede6dc] pt-3.5 text-xs leading-relaxed text-[#524c44] sm:mt-5 sm:pt-4">
                  Mencakup PTN, PTS, institut, politeknik, dan sekolah tinggi di{" "}
                  {selectedCity} serta sekitarnya.
                </p>
              </div>

              <div className="flex w-[86vw] max-w-[340px] shrink-0 snap-center flex-col justify-between rounded-2xl border border-[#ded6ca] bg-white p-5 md:w-auto md:max-w-none md:p-6">
                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-display text-xl font-semibold text-[#181614] sm:text-2xl">
                      {isEn ? "Recommended Spots & Venues" : "Rekomendasi Spot & Venue"}
                    </h3>
                    <span className="shrink-0 text-xs font-semibold text-[#7a5329]">
                      {cityDetails.venues.length} spot populer
                    </span>
                  </div>
                  <ul className="mt-3.5 grid max-h-[260px] grid-cols-1 gap-x-4 gap-y-2 overflow-y-auto pr-2 sm:mt-4 sm:max-h-[380px] sm:grid-cols-2 sm:gap-y-2.5">
                    {cityDetails.venues.map((venue) => (
                      <li
                        key={venue}
                        className="flex items-start gap-2 text-sm text-[#181614]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#344036]"
                        />
                        <span>{venue}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="mt-4 border-t border-[#ede6dc] pt-3.5 text-xs leading-relaxed text-[#524c44] sm:mt-5 sm:pt-4">
                  {cityDetails.note}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Booking Section (Connected to Laravel API) */}
        <section
          id="reservasi"
          aria-labelledby="heading-reservasi"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a5329]">
                Reservasi &amp; Cek Slot
              </p>
              <h2
                id="heading-reservasi"
                className="mt-2 font-display text-3xl font-semibold text-[#181614] sm:text-4xl"
              >
                {isEn
                  ? "Schedule Your Graduation Session"
                  : "Jadwalkan Sesi Wisuda Bersama Kavia Graduation"}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#524c44]">
                {isEn
                  ? "Fill in your campus, city, and preferred graduation date. Your booking is locked directly on our live calendar to prevent double bookings."
                  : "Isi detail kampus, kota, dan rencana tanggal wisuda Anda. Permintaan reservasi disimpan langsung ke sistem backend Laravel kami dengan kode referensi unik untuk konfirmasi jadwal dan pricelist."}
              </p>

              <div className="mt-8 space-y-5 rounded-2xl border border-[#ded6ca] bg-white p-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7a5329]">
                    {isEn ? "Kavia Grads. Booking Process" : "Alur Booking Kavia Grads."}
                  </p>
                  <ol className="mt-4 space-y-3">
                    {bookingProcess.map((item) => (
                      <li key={item.step} className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold ${
                            isDark
                              ? "bg-[#31342e] text-[#d6b287]"
                              : "bg-[#181614] text-[#d4ae82]"
                          }`}
                        >
                          {item.step}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-[#181614]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#524c44]">
                            {item.detail}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="border-t border-[#ede6dc] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7a5329]">
                    {isEn ? "Key Terms & Conditions" : "Ketentuan Utama"}
                  </p>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#524c44]">
                    {termsSummary.map((rule) => (
                      <li key={rule} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                            isDark ? "bg-[#8ea391]" : "bg-[#7a5329]"
                          }`}
                        />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleBookingSubmit}
                noValidate
                className="theme-form-shell rounded-2xl border p-6 shadow-sm sm:p-8"
              >
                <p className={`mb-1 text-xs font-bold uppercase tracking-[0.12em] ${isDark ? "text-[#d4ae82]" : "text-[#7a5329]"}`}>
                  {isEn ? "Step 1: Your Details & Package" : "Langkah 1: Isi Data Pemesan & Pilihan Paket"}
                </p>
                <p className={`mb-4 text-xs ${isDark ? "text-[#c8d1e0]" : "text-[#4e5b73]"}`}>
                  {isEn
                    ? "Fill in the boxes marked with * below, then pick your date."
                    : "Isi kolom bertanda bintang (*) di bawah ini, lalu pilih tanggal foto."}
                </p>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="full_name"
                      className={`block text-xs font-semibold uppercase tracking-[0.1em] ${isDark ? "text-[#d4ae82]" : "text-[#524c44]"}`}
                    >
                      {isEn ? "Full Name *" : "Nama Lengkap *"}
                    </label>
                    <input
                      id="full_name"
                      name="full_name"
                      type="text"
                      required
                      value={bookingForm.full_name}
                      onChange={(e) =>
                        setBookingForm({
                          ...bookingForm,
                          full_name: e.target.value,
                        })
                      }
                      placeholder={isEn ? "Your full name" : "Nama lengkap Anda"}
                      className="theme-input mt-2 min-h-[48px] w-full rounded-xl border px-3.5 text-base"
                    />
                    {bookingFieldErrors.full_name && (
                      <p className={`mt-1.5 text-xs font-medium ${isDark ? "text-[#f5b7a5]" : "text-[#b91c1c]"}`}>
                        {bookingFieldErrors.full_name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="whatsapp"
                      className={`block text-xs font-semibold uppercase tracking-[0.1em] ${isDark ? "text-[#d4ae82]" : "text-[#524c44]"}`}
                    >
                      {isEn ? "WhatsApp Number *" : "Nomor WhatsApp *"}
                    </label>
                    <input
                      id="whatsapp"
                      name="whatsapp"
                      type="tel"
                      required
                      value={bookingForm.whatsapp}
                      onChange={(e) =>
                        setBookingForm({
                          ...bookingForm,
                          whatsapp: e.target.value,
                        })
                      }
                      placeholder="0812xxxxxxxx"
                      className="theme-input mt-2 min-h-[48px] w-full rounded-xl border px-3.5 text-base"
                    />
                    {bookingFieldErrors.whatsapp && (
                      <p className={`mt-1.5 text-xs font-medium ${isDark ? "text-[#f5b7a5]" : "text-[#b91c1c]"}`}>
                        {bookingFieldErrors.whatsapp}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="email"
                      className={`block text-xs font-semibold uppercase tracking-[0.1em] ${isDark ? "text-[#d4ae82]" : "text-[#524c44]"}`}
                    >
                      {isEn ? "Email Address *" : "Alamat Email *"}
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={bookingForm.email}
                      onChange={(e) =>
                        setBookingForm({
                          ...bookingForm,
                          email: e.target.value,
                        })
                      }
                      placeholder="email@domain.com"
                      className="theme-input mt-2 min-h-[48px] w-full rounded-xl border px-3.5 text-base"
                    />
                    {bookingFieldErrors.email && (
                      <p className={`mt-1.5 text-xs font-medium ${isDark ? "text-[#f5b7a5]" : "text-[#b91c1c]"}`}>
                        {bookingFieldErrors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="city"
                      className={`block text-xs font-semibold uppercase tracking-[0.1em] ${isDark ? "text-[#d4ae82]" : "text-[#524c44]"}`}
                    >
                      {isEn ? "City *" : "Kota Layanan *"}
                    </label>
                    <select
                      id="city"
                      name="city"
                      value={bookingForm.city}
                      onChange={(e) =>
                        setBookingForm({ ...bookingForm, city: e.target.value })
                      }
                      className="theme-input mt-2 min-h-[48px] w-full rounded-xl border px-3.5 text-base"
                    >
                      {CITIES.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="campus"
                      className={`block text-xs font-semibold uppercase tracking-[0.1em] ${isDark ? "text-[#d4ae82]" : "text-[#524c44]"}`}
                    >
                      {isEn ? "Campus / Venue *" : "Kampus / Tempat Foto *"}
                    </label>
                    <input
                      id="campus"
                      name="campus"
                      type="text"
                      required
                      value={bookingForm.campus}
                      onChange={(e) =>
                        setBookingForm({
                          ...bookingForm,
                          campus: e.target.value,
                        })
                      }
                      placeholder={isEn ? "e.g. UGM / Rumah Pesik" : "Contoh: UNY / Rumah Pesik"}
                      className="theme-input mt-2 min-h-[48px] w-full rounded-xl border px-3.5 text-base"
                    />
                    {bookingFieldErrors.campus && (
                      <p className={`mt-1.5 text-xs font-medium ${isDark ? "text-[#f5b7a5]" : "text-[#b91c1c]"}`}>
                        {bookingFieldErrors.campus}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="session_type"
                      className={`block text-xs font-semibold uppercase tracking-[0.1em] ${isDark ? "text-[#d4ae82]" : "text-[#524c44]"}`}
                    >
                      {isEn ? "Session Category" : "Jenis Sesi"}
                    </label>
                    <select
                      id="session_type"
                      name="session_type"
                      value={bookingForm.session_type}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        const matched = packages.find((p) => p.name === nextType);
                        setBookingForm({
                          ...bookingForm,
                          session_type: nextType,
                          package_slug: matched ? matched.slug : bookingForm.package_slug,
                        });
                      }}
                      className="theme-input mt-2 min-h-[48px] w-full rounded-xl border px-3.5 text-base"
                    >
                      {SESSION_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="package_slug"
                      className={`block text-xs font-semibold uppercase tracking-[0.1em] ${isDark ? "text-[#d4ae82]" : "text-[#524c44]"}`}
                    >
                      {isEn ? "Selected Package" : "Pilihan Paket"}
                    </label>
                    <select
                      id="package_slug"
                      name="package_slug"
                      value={bookingForm.package_slug}
                      onChange={(e) => {
                        const nextSlug = e.target.value;
                        const matched = packages.find((p) => p.slug === nextSlug);
                        setBookingForm({
                          ...bookingForm,
                          package_slug: nextSlug,
                          session_type: matched ? matched.name : bookingForm.session_type,
                        });
                      }}
                      className="theme-input mt-2 min-h-[48px] w-full rounded-xl border px-3.5 text-base"
                    >
                      {packages.map((pkg) => (
                        <option key={pkg.slug} value={pkg.slug}>
                          {pkg.name} ({pkg.price_label})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div id="availability-section" className="mt-5">
                  <AvailabilityPicker
                    selectedDate={bookingForm.preferred_date}
                    selectedSlot={bookingForm.time_slot}
                    refreshKey={availabilityRefreshKey}
                    onSelectDate={(date) =>
                      setBookingForm((prev) => ({
                        ...prev,
                        preferred_date: date,
                      }))
                    }
                    onSelectSlot={(slot) =>
                      setBookingForm((prev) => ({
                        ...prev,
                        time_slot: slot,
                      }))
                    }
                    dateError={bookingFieldErrors.preferred_date}
                    slotError={bookingFieldErrors.time_slot}
                  />
                </div>

                <div className="mt-5">
                  <label
                    htmlFor="notes"
                    className={`block text-xs font-semibold uppercase tracking-[0.1em] ${isDark ? "text-[#d4ae82]" : "text-[#524c44]"}`}
                  >
                    {isEn ? "Additional Notes (Optional)" : "Catatan Tambahan (Opsional)"}
                  </label>
                  <textarea
                    id="notes"
                    name="notes"
                    rows={3}
                    maxLength={600}
                    value={bookingForm.notes}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, notes: e.target.value })
                    }
                    placeholder={
                      isEn
                        ? "Number of people, preferred concept, or extra add-on requests..."
                        : "Jumlah orang, permintaan konsep khusus, atau tambahan add-on..."
                    }
                    className="theme-input mt-2 w-full rounded-xl border p-3.5 text-sm"
                  />
                </div>

                {bookingState === "error" && bookingFeedback && (
                  <div
                    role="alert"
                    className={`mt-5 rounded-xl border px-4 py-3 text-sm ${
                      isDark
                        ? "border-[#e07a5f] bg-[#2a1a16] text-[#ffd6c9]"
                        : "border-[#dc2626] bg-[#fee2e2] text-[#7f1d1d]"
                    }`}
                  >
                    <p>
                      <strong>{isEn ? "Unable to submit booking:" : "Gagal mengirim reservasi:"}</strong>{" "}
                      {bookingFeedback}
                    </p>
                    {Object.keys(bookingFieldErrors).length > 0 && (
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                        {Object.entries(bookingFieldErrors).map(([field, msg]) => (
                          <li key={field}>{msg}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {bookingState === "success" && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`mt-5 rounded-xl border px-4 py-4 text-sm ${
                      isDark
                        ? "border-[#d4ae82] bg-[#1f1b15] text-[#f7f3ec]"
                        : "border-[#15803d] bg-[#dcfce7] text-[#14532d]"
                    }`}
                  >
                    <p className="font-semibold">
                      {isEn ? "Booking Recorded" : "Reservasi Tercatat"}{" "}
                      {bookingRefCode ? `(${isEn ? "Code" : "Kode"}: ${bookingRefCode})` : ""}
                    </p>
                    <p className="mt-1 text-xs">
                      {bookingFeedback}
                    </p>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <p className={`text-xs ${isDark ? "text-[#b9b2a8]" : "text-[#524c44]"}`}>
                    {isEn
                      ? "Your data is only used for graduation session scheduling."
                      : "Data Anda hanya digunakan untuk penjadwalan sesi wisuda."}
                  </p>
                  <button
                    type="submit"
                    disabled={bookingState === "submitting"}
                    className={`inline-flex min-h-[48px] items-center justify-center rounded-xl px-7 py-3 text-sm font-semibold transition-colors disabled:opacity-60 ${
                      isDark
                        ? "bg-[#c6a75e] text-[#1f2a44] hover:bg-[#d4b874]"
                        : "bg-[#1f2a44] text-[#faf7f2] hover:bg-[#2a3859]"
                    }`}
                  >
                    {bookingState === "submitting"
                      ? isEn ? "Submitting..." : "Mengirim Reservasi..."
                      : isEn ? "Submit Booking Now" : "Kirim Reservasi Sekarang"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* FAQ Section (Helps everyday visitors & boosts Google Rich Results SEO) */}
        <section
          id="faq"
          aria-labelledby="heading-faq"
          className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 md:pb-20"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a5329]">
              {isEn ? "Frequently Asked Questions" : "Pertanyaan Umum"}
            </p>
            <h2
              id="heading-faq"
              className="mt-2 font-display text-2xl font-semibold text-[#181614] sm:text-4xl"
            >
              {isEn
                ? "About Our Graduation Photography Service"
                : "Info Seputar Jasa Fotografer & Foto Wisuda"}
            </h2>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
            {[
              {
                qId: "Berapa harga paket jasa foto wisuda di Kavia Graduation?",
                qEn: "How much are the graduation photo packages?",
                aId: "Harga paket mulai Rp 250.000 (Pre/Post Graduation), Rp 275.000 (Personal), Rp 300.000 (Keluarga), Rp 375.000 (Couple), hingga Rp 550.000 (Group 5 wisudawan). Semua paket sudah termasuk 60 menit unlimited shoot dan seluruh file asli via Google Drive.",
                aEn: "Packages start from Rp 250.000 (Pre/Post Graduation) up to Rp 550.000 (Group Session for 5 graduates), including 60 minutes unlimited shoot and all original + edited files via Google Drive.",
              },
              {
                qId: "Area kampus & lokasi mana saja yang dilayani?",
                qEn: "Which campuses and cities do you cover?",
                aId: "Tim fotografer kami melayani seluruh kampus PTN/PTS serta spot outdoor dan venue heritage di Yogyakarta (UGM, UNY, UII, UMY, UPN, UIN, UAD, Amikom, dll.), Solo (UNS, UMS, ISI), dan Semarang (UNDIP, UNNES, UDINUS, Unika).",
                aEn: "We cover all universities, colleges, and iconic outdoor or heritage venues across Yogyakarta, Solo, and Semarang.",
              },
              {
                qId: "Bagaimana cara booking jadwal agar tidak bentrok?",
                qEn: "How do I book a graduation session without schedule conflicts?",
                aId: "Pilih tanggal dan slot jam (Pagi, Siang, atau Sore) langsung di formulir reservasi pada halaman ini. Slot yang sudah terisi otomatis terkunci sehingga tidak terjadi double booking.",
                aEn: "Choose your preferred date and time slot (Morning, Midday, or Afternoon) in the live booking calendar above. Booked slots lock automatically to prevent double booking.",
              },
              {
                qId: "Berapa lama hasil foto wisuda dikirim?",
                qEn: "When will the graduation photos be delivered?",
                aId: "Seluruh file foto asli dan hasil edit pilihan dikirim melalui tautan Google Drive dalam 3 sampai 14 hari kerja setelah sesi foto selesai.",
                aEn: "All original files and selected edited photos are delivered via Google Drive within 3 to 14 working days after your session.",
              },
            ].map((item) => (
              <details
                key={item.qId}
                className="group rounded-2xl border border-[#ded6ca] bg-white px-5 py-4"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[#181614] sm:text-base">
                  <span>{isEn ? item.qEn : item.qId}</span>
                  <span
                    aria-hidden="true"
                    className="shrink-0 text-xs font-bold text-[#7a5329] transition-transform group-open:rotate-180"
                  >
                    ▾
                  </span>
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-[#524c44]">
                  {isEn ? item.aEn : item.aId}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Social Strip (Matching Reference Instagram Band) */}
        <section
          aria-label="Galeri media sosial Kavia Graduation"
          className="border-t border-[#2a2621] bg-[#181614] py-8 text-[#f7f3ec]"
        >
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center">
            <div className="shrink-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#b9b2a8]">
                Ikuti Karya Terbaru
              </p>
              <a
                href={brand.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 block font-display text-2xl font-semibold text-[#d4ae82] hover:underline"
              >
                {brand.instagram_handle}
              </a>
              <a
                href={brand.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-0.5 block text-xs text-[#d7d1c8] hover:text-[#f7f3ec]"
              >
                TikTok: {brand.tiktok_handle}
              </a>
            </div>

            <div className="grid w-full grid-cols-3 gap-3 sm:grid-cols-6">
              {FALLBACK_PORTFOLIO.map((item) => (
                <a
                  key={item.slug}
                  href={brand.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Lihat ${item.title} di Instagram Kavia Graduation`}
                  className="group block aspect-square overflow-hidden rounded-xl bg-[#11100e]"
                >
                  <img
                    src={item.image_path}
                    alt={item.alt_text}
                    width={240}
                    height={240}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Editorial Footer (Compact Side-by-Side on Mobile, Distinct Light & Dark Surface) */}
      <footer className="theme-footer border-t pb-20 lg:pb-0">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-6 px-4 py-8 sm:px-6 sm:py-12 md:grid-cols-3 md:gap-10 lg:grid-cols-12">
          <div className="col-span-2 md:col-span-1 lg:col-span-5">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <KaviaApertureMark className={`h-7 w-7 sm:h-8 sm:w-8 ${isDark ? "text-[#d4ae82]" : "text-[#7a5329]"}`} />
              <span className={`font-display text-xl font-semibold sm:text-2xl ${isDark ? "text-[#f7f3ec]" : "text-[#181614]"}`}>
                {brand.wordmark}
              </span>
            </div>
            <p className="mt-2.5 max-w-sm text-xs leading-relaxed sm:mt-4 sm:text-sm">
              {isEn
                ? "Timeless, elegant, and meaningful graduation photo & video for Yogyakarta, Solo, and Semarang."
                : "Foto dan video wisuda bergaya timeless, elegant, dan meaningful untuk Yogyakarta, Solo, dan Semarang."}
            </p>
          </div>

          <div className="col-span-1 lg:col-span-3">
            <h2 className={`text-[11px] font-semibold uppercase tracking-[0.16em] sm:text-xs ${isDark ? "text-[#f7f3ec]" : "text-[#181614]"}`}>
              {isEn ? "Navigation" : "Navigasi"}
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-xs sm:mt-4 sm:space-y-2.5 sm:text-sm">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="transition-colors hover:underline"
                  >
                    {isEn ? item.labelEn : item.labelId}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-1 lg:col-span-4">
            <h2 className={`text-[11px] font-semibold uppercase tracking-[0.16em] sm:text-xs ${isDark ? "text-[#f7f3ec]" : "text-[#181614]"}`}>
              {isEn ? "Service Areas" : "Area Layanan"}
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-xs sm:mt-4 sm:space-y-2.5 sm:text-sm">
              {brand.cities.map((city) => (
                <li key={city}>{city}</li>
              ))}
              <li>
                <a
                  href="#paket"
                  className={`font-semibold hover:underline ${isDark ? "text-[#d4ae82]" : "text-[#7a5329]"}`}
                >
                  {isEn ? "View Pricelist" : "Lihat Pricelist"}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className={`border-t ${isDark ? "border-[#24201b]" : "border-[#dfd7cc]"}`}>
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-[11px] sm:flex-row sm:gap-3 sm:px-6 sm:py-5 sm:text-xs">
            <p>© {new Date().getFullYear()} Kavia Graduation. Yogyakarta · Solo · Semarang.</p>
            <div className="flex items-center gap-5">
              <a
                href={brand.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Instagram
              </a>
              <a
                href={brand.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                TikTok
              </a>
              <a
                href="/admin"
                className="font-semibold hover:underline"
              >
                Admin
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Accessible Lightbox Modal (R-26, R-32) */}
      {activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100e]/90 p-4"
          onClick={() => setSelectedPhotoIndex(null)}
        >
          <div
            className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-2xl border border-[#3a342c] bg-[#161411] text-[#f7f3ec] md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#11100e] md:col-span-7">
              <img
                src={resolveImageSrc(activePhoto.image_path)}
                alt={activePhoto.alt_text}
                width={800}
                height={1000}
                className="h-full max-h-[65vh] w-full object-contain md:max-h-[82vh]"
              />
            </div>
            <div className="flex flex-col justify-between p-6 md:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#d4ae82]">
                    {activePhoto.city} · {activePhoto.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPhotoIndex(null)}
                    aria-label="Tutup tampilan foto"
                    className="min-h-[44px] min-w-[44px] rounded-lg border border-[#3a342c] px-3 text-xs font-semibold text-[#f7f3ec] hover:border-[#d4ae82]"
                  >
                    Tutup
                  </button>
                </div>
                <h3
                  id="lightbox-title"
                  className="mt-4 font-display text-3xl font-semibold text-[#f7f3ec]"
                >
                  {activePhoto.title}
                </h3>
                <p className="mt-2 text-sm text-[#d4ae82]">
                  {activePhoto.campus}
                </p>
                <p className="text-xs text-[#b9b2a8]">{activePhoto.venue}</p>
                {activePhoto.caption && (
                  <p className="mt-4 text-sm leading-relaxed text-[#d7d1c8]">
                    {activePhoto.caption}
                  </p>
                )}
              </div>

              <div className="mt-6 space-y-3 border-t border-[#2a2621] pt-5">
                <button
                  type="button"
                  onClick={() => {
                    const photoCity = CITIES.includes(activePhoto.city)
                      ? activePhoto.city
                      : "Yogyakarta";
                    setBookingForm((prev) => ({
                      ...prev,
                      city: photoCity,
                      campus: activePhoto.venue,
                    }));
                    setSelectedPhotoIndex(null);
                    document
                      .getElementById("reservasi")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#d4ae82] px-5 text-sm font-semibold text-[#11100e] hover:bg-[#c59b6b]"
                >
                  Pesan Sesi Seperti Ini
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedPhotoIndex((prev) =>
                        prev === null
                          ? null
                          : (prev - 1 + portfolio.length) % portfolio.length
                      )
                    }
                    className="min-h-[44px] flex-1 rounded-lg border border-[#3a342c] text-xs font-semibold text-[#f7f3ec] hover:border-[#d4ae82]"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedPhotoIndex((prev) =>
                        prev === null ? null : (prev + 1) % portfolio.length
                      )
                    }
                    className="min-h-[44px] flex-1 rounded-lg border border-[#3a342c] text-xs font-semibold text-[#f7f3ec] hover:border-[#d4ae82]"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Friendly Mobile Bottom Action Bar (Always-visible app-style navigation for everyday users on < lg) */}
      <nav
        aria-label={isEn ? "Quick mobile menu" : "Menu cepat bawah"}
        className={`fixed inset-x-0 bottom-0 z-40 border-t lg:hidden ${
          isDark
            ? "border-[#38496e] bg-[#161f33]/98 text-[#f6f1e7]"
            : "border-[#e8dcc8] bg-[#faf7f2]/98 text-[#1f2a44]"
        }`}
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-center px-1 py-1.5">
          {[
            {
              href: "#beranda",
              labelId: "Beranda",
              labelEn: "Home",
              icon: (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" />
                </svg>
              ),
            },
            {
              href: "#portofolio",
              labelId: "Foto",
              labelEn: "Photos",
              icon: (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <circle cx="8.5" cy="10" r="1.5" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 15l-5-5L5 19" />
                </svg>
              ),
            },
            {
              href: "#paket",
              labelId: "Harga",
              labelEn: "Prices",
              icon: (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                  <circle cx="7" cy="7" r="1.25" fill="currentColor" />
                </svg>
              ),
            },
            {
              href: "#venue",
              labelId: "Lokasi",
              labelEn: "Venues",
              icon: (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z" />
                  <circle cx="12" cy="11" r="2.2" />
                </svg>
              ),
            },
            {
              href: "#reservasi",
              labelId: "Pesan",
              labelEn: "Book",
              highlight: true,
              icon: (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path strokeLinecap="round" d="M16 3v4M8 3v4M3 10h18" />
                </svg>
              ),
            },
          ].map((item) => {
            const isActive = activeMobileSection === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setActiveMobileSection(item.href)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold transition-colors ${
                  item.highlight
                    ? isDark
                      ? "bg-[#c6a75e] text-[#1f2a44]"
                      : "bg-[#1f2a44] text-[#faf7f2]"
                    : isActive
                      ? isDark
                        ? "text-[#c6a75e]"
                        : "text-[#1f2a44] underline underline-offset-4"
                      : isDark
                        ? "text-[#c8d1e0]"
                        : "text-[#4e5b73]"
                }`}
              >
                {item.icon}
                <span>{isEn ? item.labelEn : item.labelId}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
