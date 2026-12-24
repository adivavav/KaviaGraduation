"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { API_BASE_URL } from "@/lib/catalog";
import {
  KaviaApertureMark,
  MoonIcon,
  RefreshIcon,
  SunIcon,
} from "@/components/BrandIcons";
import { exportFinanceToExcel } from "@/lib/exportFinanceExcel";
import { usePreferences } from "@/lib/preferences";

interface AdminUser {
  name: string;
  email: string;
}

interface AdminMetrics {
  total_bookings: number;
  pending_bookings: number;
  confirmed_bookings: number;
  completed_bookings: number;
  cancelled_bookings: number;
  total_packages: number;
  total_portfolio: number;
  gross_revenue: number;
  total_collected: number;
  total_outstanding: number;
  manual_income_total?: number;
  manual_expense_total?: number;
  net_balance?: number;
}

interface AdminFinanceEntry {
  id: number;
  entry_date: string;
  type: "income" | "expense";
  category: string;
  title: string;
  amount: number;
  payment_method: string | null;
  notes: string | null;
}

interface AdminBooking {
  id: number;
  reference_code: string;
  full_name: string;
  email: string;
  whatsapp: string;
  city: string;
  campus: string;
  session_type: string;
  package_slug: string | null;
  preferred_date: string;
  time_slot: string;
  time_slot_label: string;
  notes: string | null;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  package_price: number;
  addon_amount: number;
  discount_amount: number;
  total_bill: number;
  amount_paid: number;
  remaining_balance: number;
  payment_status: "unpaid" | "dp_paid" | "paid" | "refunded";
  payment_method: string | null;
  paid_at: string | null;
  created_at: string | null;
}

interface AdminPackage {
  id: number;
  slug: string;
  name: string;
  tier_code: string;
  summary: string;
  duration_label: string;
  price_label: string;
  base_price: number;
  city_coverage: string;
}

interface AdminPortfolioItem {
  id: number;
  slug: string;
  title: string;
  category: string;
  campus: string;
  venue: string;
  city: string;
  image_path: string;
  caption: string | null;
}

type AdminSection =
  | "overview"
  | "bookings"
  | "schedule"
  | "finance"
  | "packages"
  | "portfolio";

const TOKEN_STORAGE_KEY = "kavia_admin_token";

const STATUS_BADGE: Record<
  AdminBooking["status"],
  { labelId: string; labelEn: string; className: string }
> = {
  pending: {
    labelId: "Menunggu",
    labelEn: "Pending",
    className: "border-[#b45309] bg-[#fef3c7] text-[#78350f]",
  },
  confirmed: {
    labelId: "Terkonfirmasi",
    labelEn: "Confirmed",
    className: "border-[#15803d] bg-[#dcfce7] text-[#14532d]",
  },
  completed: {
    labelId: "Selesai",
    labelEn: "Completed",
    className: "border-[#334155] bg-[#e2e8f0] text-[#0f172a]",
  },
  cancelled: {
    labelId: "Dibatalkan",
    labelEn: "Cancelled",
    className: "border-[#b91c1c] bg-[#fee2e2] text-[#7f1d1d]",
  },
};

const PAYMENT_BADGE: Record<
  AdminBooking["payment_status"],
  { labelId: string; labelEn: string; className: string }
> = {
  unpaid: {
    labelId: "Belum Bayar",
    labelEn: "Unpaid",
    className: "border-[#b91c1c] bg-[#fee2e2] text-[#7f1d1d]",
  },
  dp_paid: {
    labelId: "DP Masuk",
    labelEn: "Deposit Paid",
    className: "border-[#b45309] bg-[#fef3c7] text-[#78350f]",
  },
  paid: {
    labelId: "Lunas",
    labelEn: "Paid in Full",
    className: "border-[#15803d] bg-[#dcfce7] text-[#14532d]",
  },
  refunded: {
    labelId: "Refund",
    labelEn: "Refunded",
    className: "border-[#475569] bg-[#e2e8f0] text-[#1e293b]",
  },
};

const SECTION_TITLES: Record<
  AdminSection,
  { titleId: string; titleEn: string; subtitleId: string; subtitleEn: string }
> = {
  overview: {
    titleId: "Ringkasan Operasional",
    titleEn: "Operational Overview",
    subtitleId: "Pantau reservasi terbaru, jadwal terdekat, dan performa pendapatan Kavia Grads.",
    subtitleEn: "Monitor recent bookings, upcoming schedules, and Kavia Grads. revenue.",
  },
  bookings: {
    titleId: "Manajemen Reservasi",
    titleEn: "Booking Management",
    subtitleId: "Tambah, ubah detail, konfirmasi jadwal, catat pembayaran, atau hapus reservasi.",
    subtitleEn: "Create, edit details, confirm schedules, record payments, or delete bookings.",
  },
  schedule: {
    titleId: "Jadwal & Slot Sesi",
    titleEn: "Schedule & Time Slots",
    subtitleId: "Pilih tanggal untuk mencatat booking offline, menutup slot libur, atau mengosongkan jadwal kembali.",
    subtitleEn: "Pick any date to record offline bookings, block holiday slots, or release booked slots.",
  },
  finance: {
    titleId: "Laporan Keuangan & Ekspor Excel",
    titleEn: "Financial Report & Excel Export",
    subtitleId: "Rekap pemasukan DP/pelunasan, sisa tagihan belum dibayar, dan ekspor langsung ke file .xlsx rapi.",
    subtitleEn: "Track deposits, full payments, remaining balances, and export directly to a formatted .xlsx file.",
  },
  packages: {
    titleId: "Kelola Paket & Harga",
    titleEn: "Packages & Pricing",
    subtitleId: "Tambah paket baru, perbarui harga dasar dan ringkasan, atau hapus paket.",
    subtitleEn: "Add new packages, update base pricing and summaries, or remove packages.",
  },
  portfolio: {
    titleId: "Kelola Portofolio Galeri",
    titleEn: "Portfolio Gallery",
    subtitleId: "Unggah foto karya baru, edit informasi kampus/venue, atau hapus item galeri.",
    subtitleEn: "Upload new portfolio photos, edit campus/venue details, or delete gallery items.",
  },
};

function formatRupiah(amount: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(amount || 0))}`;
}

function formatWhatsAppLink(rawPhone: string, refCode: string, name: string): string {
  const digits = rawPhone.replace(/[^0-9]/g, "");
  const normalized = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
      ? digits
      : `62${digits}`;
  const text = encodeURIComponent(
    `Halo Kak ${name}, kami dari tim Kavia Grads. mengonfirmasi permintaan reservasi kode ${refCode}.`
  );
  return `https://wa.me/${normalized}?text=${text}`;
}

export default function AdminDashboardPage() {
  const { theme, toggleTheme, lang, setLang } = usePreferences();
  const isEn = lang === "en";
  const isDark = theme === "dark";

  const resolveImageSrc = (path: string) =>
    path.startsWith("/uploads/") ? `${API_BASE_URL}${path}` : path;

  const [token, setToken] = useState<string | null>(null);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [canInstallApp, setCanInstallApp] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.__kaviaInstallPrompt) {
      setCanInstallApp(true);
    }
    const onReady = () => setCanInstallApp(true);
    window.addEventListener("kavia-install-ready", onReady);
    return () => window.removeEventListener("kavia-install-ready", onReady);
  }, []);

  const handleInstallApp = async () => {
    const promptEvent = window.__kaviaInstallPrompt;
    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") {
        window.__kaviaInstallPrompt = null;
        setCanInstallApp(false);
      }
      setMobileMoreOpen(false);
    } else {
      setNotice({
        type: "ok",
        text: isEn
          ? "To install as an app: open your browser menu (Share / ⋮) and choose 'Add to Home Screen'."
          : "Untuk memasang sebagai aplikasi di HP: buka menu browser (Bagikan / ⋮) lalu pilih 'Tambahkan ke Layar Utama'.",
      });
      setMobileMoreOpen(false);
    }
  };

  // Login & Forgot Password state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginSuccessMsg, setLoginSuccessMsg] = useState("");
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  const [authView, setAuthView] = useState<"login" | "forgot" | "reset">("login");
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetInfo, setResetInfo] = useState("");
  const [devResetCode, setDevResetCode] = useState<string | null>(null);

  // Authenticated Change Password modal state
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [changePwdDraft, setChangePwdDraft] = useState({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
  });
  const [changePwdSubmitting, setChangePwdSubmitting] = useState(false);
  const [changePwdError, setChangePwdError] = useState("");

  // Active classic sidebar section
  const [activeSection, setActiveSection] = useState<AdminSection>("overview");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedBookingId, setExpandedBookingId] = useState<number | null>(null);

  // Finance filter state
  const [financeMonth, setFinanceMonth] = useState<string>("all");
  const [financePaymentFilter, setFinancePaymentFilter] = useState<string>("all");
  const [exportingExcel, setExportingExcel] = useState(false);

  // Data state
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [allBookings, setAllBookings] = useState<AdminBooking[]>([]);
  const [financeEntries, setFinanceEntries] = useState<AdminFinanceEntry[]>([]);
  const [packages, setPackages] = useState<AdminPackage[]>([]);
  const [portfolio, setPortfolio] = useState<AdminPortfolioItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Schedule manager & offline booking modal state
  const [selectedScheduleDate, setSelectedScheduleDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [offlineSlotTarget, setOfflineSlotTarget] = useState<{
    date: string;
    slot: "pagi" | "siang" | "sore";
  } | null>(null);
  const [offlineDraft, setOfflineDraft] = useState({
    full_name: "",
    whatsapp: "",
    city: "Yogyakarta",
    campus: "",
    package_slug: "personal-packages",
    amount_paid: 0,
    payment_method: "Cash",
    notes: "",
  });
  const [offlineSubmitting, setOfflineSubmitting] = useState(false);

  // Inline payment editor state
  const [paymentModalBooking, setPaymentModalBooking] = useState<AdminBooking | null>(null);
  const [paymentDraft, setPaymentDraft] = useState({
    package_price: 0,
    addon_amount: 0,
    discount_amount: 0,
    amount_paid: 0,
    payment_status: "unpaid" as AdminBooking["payment_status"],
    payment_method: "Transfer BCA",
  });

  // Package & portfolio editors
  const [editingPkgId, setEditingPkgId] = useState<number | null>(null);
  const [pkgDraft, setPkgDraft] = useState({
    name: "",
    price_label: "",
    base_price: 0,
    summary: "",
  });

  const [editingPortfolioId, setEditingPortfolioId] = useState<number | null>(null);
  const [portfolioDraft, setPortfolioDraft] = useState({
    title: "",
    category: "solo",
    campus: "",
    venue: "",
    city: "Yogyakarta",
  });

  // Edit booking modal state
  const [editBookingModal, setEditBookingModal] = useState<AdminBooking | null>(null);
  const [editBookingDraft, setEditBookingDraft] = useState({
    full_name: "",
    whatsapp: "",
    city: "Yogyakarta",
    campus: "",
    notes: "",
  });

  // Create package modal state
  const [showCreatePkg, setShowCreatePkg] = useState(false);
  const [newPkgDraft, setNewPkgDraft] = useState({
    name: "",
    tier_code: "1 WISUDAWAN",
    duration_label: "60 Menit",
    price_label: "Start from Rp 300.000",
    base_price: 300000,
    summary: "",
    deliverablesText: "60 Menit Unlimited Shoot\n1 Lokasi Sesi\nAll File On Drive + 20 File Edit",
  });

  // Create portfolio modal state
  const [showCreatePortfolio, setShowCreatePortfolio] = useState(false);
  const [newPortfolioDraft, setNewPortfolioDraft] = useState({
    title: "",
    category: "solo",
    campus: "",
    venue: "",
    city: "Yogyakarta",
    caption: "",
  });
  const [newPortfolioFile, setNewPortfolioFile] = useState<File | null>(null);

  // Manual Finance Entry Modal (Income / Expense)
  const [financeEntryModal, setFinanceEntryModal] = useState<{
    mode: "create" | "edit";
    id?: number;
  } | null>(null);
  const [financeEntryDraft, setFinanceEntryDraft] = useState({
    entry_date: new Date().toISOString().slice(0, 10),
    type: "expense" as "income" | "expense",
    category: "Transport & Bensin",
    title: "",
    amount: 0,
    payment_method: "Cash",
    notes: "",
  });

  const [actionBusyId, setActionBusyId] = useState<number | null>(null);

  const fetchDashboard = useCallback(
    async (authToken: string, status = statusFilter, search = searchQuery) => {
      setLoadingData(true);
      try {
        const params = new URLSearchParams();
        if (status !== "all") params.set("status", status);
        if (search.trim() !== "") params.set("search", search.trim());

        const res = await fetch(
          `${API_BASE_URL}/api/v1/admin/dashboard?${params.toString()}`,
          {
            cache: "no-store",
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${authToken}`,
            },
          }
        );

        if (res.status === 401) {
          sessionStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          setAdmin(null);
          return;
        }

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();
        setMetrics(data.metrics);
        setBookings(data.bookings || []);
        setAllBookings(data.all_bookings || data.bookings || []);
        setFinanceEntries(data.finance_entries || []);
        setPackages(data.packages || []);
        setPortfolio(data.portfolio || []);
      } catch {
        setNotice({
          type: "err",
          text: "Gagal memuat data dashboard dari server Laravel (port 8000).",
        });
      } finally {
        setLoadingData(false);
      }
    },
    [statusFilter, searchQuery]
  );

  useEffect(() => {
    const saved = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (!saved) {
      setAuthChecking(false);
      return;
    }

    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/admin/me`, {
          cache: "no-store",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${saved}`,
          },
        });
        if (!res.ok) {
          sessionStorage.removeItem(TOKEN_STORAGE_KEY);
          setAuthChecking(false);
          return;
        }
        const data = await res.json();
        setToken(saved);
        setAdmin(data.admin);
        await fetchDashboard(saved, "all", "");
      } catch {
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      } finally {
        setAuthChecking(false);
      }
    })();
  }, [fetchDashboard]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoginError("");
    setLoginSubmitting(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });

      const payload = await res.json();
      if (res.status === 429) {
        setLoginError("Terlalu banyak percobaan login. Tunggu 1 menit lalu coba lagi.");
        return;
      }
      if (!res.ok) {
        setLoginError(payload.message || "Email atau kata sandi admin tidak sesuai.");
        return;
      }

      sessionStorage.setItem(TOKEN_STORAGE_KEY, payload.token);
      setToken(payload.token);
      setAdmin(payload.admin);
      setLoginPassword("");
      await fetchDashboard(payload.token, "all", "");
    } catch {
      setLoginError("Tidak dapat terhubung ke server API Laravel di port 8000.");
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch(`${API_BASE_URL}/api/v1/admin/logout`, {
          method: "POST",
          headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors during logout cleanup
      }
    }
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setAdmin(null);
    setNotice(null);
  };

  const handleUpdateBookingStatus = async (
    bookingId: number,
    newStatus: AdminBooking["status"]
  ) => {
    if (!token) return;
    setActionBusyId(bookingId);
    setNotice(null);

    try {
      const res = await fetch(
        `${API_BASE_URL}/api/v1/admin/bookings/${bookingId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal memperbarui status." });
        return;
      }
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat mengubah status." });
    } finally {
      setActionBusyId(null);
    }
  };

  const openPaymentModal = (b: AdminBooking) => {
    setPaymentModalBooking(b);
    setPaymentDraft({
      package_price: b.package_price,
      addon_amount: b.addon_amount,
      discount_amount: b.discount_amount,
      amount_paid: b.amount_paid,
      payment_status: b.payment_status,
      payment_method: b.payment_method || "Transfer BCA",
    });
  };

  const handleSavePayment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token || !paymentModalBooking) return;
    setActionBusyId(paymentModalBooking.id);
    setNotice(null);

    try {
      const res = await fetch(
        `${API_BASE_URL}/api/v1/admin/bookings/${paymentModalBooking.id}/payment`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(paymentDraft),
        }
      );
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal menyimpan pembayaran." });
        return;
      }
      setPaymentModalBooking(null);
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat menyimpan pembayaran." });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteBooking = async (bookingId: number, refCode: string) => {
    if (!token) return;
    if (!window.confirm(`Hapus permanen reservasi ${refCode}? Slot jadwal akan dibuka kembali.`)) {
      return;
    }

    setActionBusyId(bookingId);
    setNotice(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/bookings/${bookingId}`, {
        method: "DELETE",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal menghapus reservasi." });
        return;
      }
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat menghapus reservasi." });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSaveBookingEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token || !editBookingModal) return;
    setActionBusyId(editBookingModal.id);
    setNotice(null);
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/v1/admin/bookings/${editBookingModal.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(editBookingDraft),
        }
      );
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal memperbarui data reservasi." });
        return;
      }
      setEditBookingModal(null);
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat memperbarui reservasi." });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCreatePackage = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;
    setActionBusyId(-1);
    setNotice(null);
    try {
      const deliverables = newPkgDraft.deliverablesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/packages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newPkgDraft.name,
          tier_code: newPkgDraft.tier_code,
          duration_label: newPkgDraft.duration_label,
          price_label: newPkgDraft.price_label,
          base_price: newPkgDraft.base_price,
          summary: newPkgDraft.summary,
          deliverables,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal menambah paket baru." });
        return;
      }
      setShowCreatePkg(false);
      setNewPkgDraft({
        name: "",
        tier_code: "1 WISUDAWAN",
        duration_label: "60 Menit",
        price_label: "Start from Rp 300.000",
        base_price: 300000,
        summary: "",
        deliverablesText: "60 Menit Unlimited Shoot\n1 Lokasi Sesi\nAll File On Drive + 20 File Edit",
      });
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat menambah paket." });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeletePackage = async (pkgId: number, name: string) => {
    if (!token) return;
    if (!window.confirm(isEn ? `Delete package "${name}"?` : `Hapus paket "${name}" dari daftar?`)) {
      return;
    }
    setActionBusyId(pkgId);
    setNotice(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/packages/${pkgId}`, {
        method: "DELETE",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal menghapus paket." });
        return;
      }
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat menghapus paket." });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCreatePortfolio = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;
    setActionBusyId(-2);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append("title", newPortfolioDraft.title);
      formData.append("category", newPortfolioDraft.category);
      formData.append("campus", newPortfolioDraft.campus);
      formData.append("venue", newPortfolioDraft.venue);
      formData.append("city", newPortfolioDraft.city);
      if (newPortfolioDraft.caption.trim()) {
        formData.append("caption", newPortfolioDraft.caption.trim());
      }
      if (newPortfolioFile) {
        formData.append("image", newPortfolioFile);
      }

      const res = await fetch(`${API_BASE_URL}/api/v1/admin/portfolio`, {
        method: "POST",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        body: formData,
      });
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal menambahkan foto portofolio." });
        return;
      }
      setShowCreatePortfolio(false);
      setNewPortfolioDraft({
        title: "",
        category: "solo",
        campus: "",
        venue: "",
        city: "Yogyakarta",
        caption: "",
      });
      setNewPortfolioFile(null);
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat mengunggah foto." });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeletePortfolio = async (itemId: number, title: string) => {
    if (!token) return;
    if (!window.confirm(isEn ? `Delete portfolio photo "${title}"?` : `Hapus foto portofolio "${title}"?`)) {
      return;
    }
    setActionBusyId(itemId);
    setNotice(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/portfolio/${itemId}`, {
        method: "DELETE",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal menghapus foto portofolio." });
        return;
      }
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat menghapus foto." });
    } finally {
      setActionBusyId(null);
    }
  };

  const openCreateFinanceEntry = (entryType: "income" | "expense") => {
    setFinanceEntryModal({ mode: "create" });
    setFinanceEntryDraft({
      entry_date: new Date().toISOString().slice(0, 10),
      type: entryType,
      category: entryType === "income" ? "Cetak Foto / Album" : "Transport & Bensin",
      title: "",
      amount: 0,
      payment_method: "Cash",
      notes: "",
    });
  };

  const openEditFinanceEntry = (entry: AdminFinanceEntry) => {
    setFinanceEntryModal({ mode: "edit", id: entry.id });
    setFinanceEntryDraft({
      entry_date: entry.entry_date,
      type: entry.type,
      category: entry.category,
      title: entry.title,
      amount: entry.amount,
      payment_method: entry.payment_method || "Cash",
      notes: entry.notes || "",
    });
  };

  const handleSaveFinanceEntry = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token || !financeEntryModal) return;
    setActionBusyId(-3);
    setNotice(null);
    try {
      const isEdit = financeEntryModal.mode === "edit" && financeEntryModal.id;
      const url = isEdit
        ? `${API_BASE_URL}/api/v1/admin/finance-entries/${financeEntryModal.id}`
        : `${API_BASE_URL}/api/v1/admin/finance-entries`;
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(financeEntryDraft),
      });
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal menyimpan transaksi kas manual." });
        return;
      }
      setFinanceEntryModal(null);
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat menyimpan transaksi kas." });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteFinanceEntry = async (entryId: number, title: string) => {
    if (!token) return;
    if (!window.confirm(isEn ? `Delete transaction "${title}"?` : `Hapus transaksi kas "${title}"?`)) {
      return;
    }
    setActionBusyId(entryId);
    setNotice(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/finance-entries/${entryId}`, {
        method: "DELETE",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal menghapus transaksi kas." });
        return;
      }
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat menghapus transaksi kas." });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSavePackage = async (pkgId: number) => {
    if (!token) return;
    setActionBusyId(pkgId);
    setNotice(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/packages/${pkgId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(pkgDraft),
      });
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal memperbarui paket." });
        return;
      }
      setEditingPkgId(null);
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat menyimpan paket." });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSavePortfolio = async (itemId: number) => {
    if (!token) return;
    setActionBusyId(itemId);
    setNotice(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/portfolio/${itemId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(portfolioDraft),
      });
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal memperbarui portofolio." });
        return;
      }
      setEditingPortfolioId(null);
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat menyimpan portofolio." });
    } finally {
      setActionBusyId(null);
    }
  };

  // Distinct YYYY-MM months available across bookings AND manual finance entries
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    allBookings.forEach((b) => {
      if (b.preferred_date && b.preferred_date.length >= 7) {
        set.add(b.preferred_date.slice(0, 7));
      }
    });
    financeEntries.forEach((f) => {
      if (f.entry_date && f.entry_date.length >= 7) {
        set.add(f.entry_date.slice(0, 7));
      }
    });
    return Array.from(set).sort().reverse();
  }, [allBookings, financeEntries]);

  const filteredFinanceEntries = useMemo(() => {
    return financeEntries.filter(
      (f) => financeMonth === "all" || f.entry_date.startsWith(financeMonth)
    );
  }, [financeEntries, financeMonth]);

  const manualFinanceTotals = useMemo(() => {
    return filteredFinanceEntries.reduce(
      (acc, f) => {
        if (f.type === "income") acc.income += f.amount;
        else acc.expense += f.amount;
        return acc;
      },
      { income: 0, expense: 0 }
    );
  }, [filteredFinanceEntries]);

  const filteredFinanceRows = useMemo(() => {
    return allBookings.filter((b) => {
      const matchMonth =
        financeMonth === "all" || b.preferred_date.startsWith(financeMonth);
      const matchPay =
        financePaymentFilter === "all" || b.payment_status === financePaymentFilter;
      return matchMonth && matchPay;
    });
  }, [allBookings, financeMonth, financePaymentFilter]);

  const financeTotals = useMemo(() => {
    return filteredFinanceRows.reduce(
      (acc, b) => {
        if (b.status === "cancelled") return acc;
        acc.gross += b.total_bill;
        acc.collected += b.amount_paid;
        acc.outstanding += b.remaining_balance;
        acc.activeCount += 1;
        return acc;
      },
      { gross: 0, collected: 0, outstanding: 0, activeCount: 0 }
    );
  }, [filteredFinanceRows]);

  // Schedule grouped by preferred_date (uses unfiltered allBookings so Reservasi filters never hide scheduled dates)
  const scheduleByDate = useMemo(() => {
    const map: Record<string, AdminBooking[]> = {};
    allBookings
      .filter((b) => b.status !== "cancelled")
      .forEach((b) => {
        if (!map[b.preferred_date]) map[b.preferred_date] = [];
        map[b.preferred_date].push(b);
      });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [allBookings]);

  const handleExportExcel = async () => {
    setExportingExcel(true);
    setNotice(null);
    try {
      const periodLabel =
        financeMonth === "all" ? "Semua Periode" : `Bulan ${financeMonth}`;
      const fileSuffix =
        financeMonth === "all"
          ? new Date().toISOString().slice(0, 10)
          : financeMonth;

      await exportFinanceToExcel({
        bookings: filteredFinanceRows,
        manualEntries: filteredFinanceEntries,
        periodLabel,
        fileSuffix,
      });

      setNotice({
        type: "ok",
        text: `File Excel Laporan-Keuangan-Kavia-Graduation-${fileSuffix}.xlsx berhasil diunduh.`,
      });
    } catch {
      setNotice({
        type: "err",
        text: "Gagal membuat file Excel. Coba ulangi beberapa saat lagi.",
      });
    } finally {
      setExportingExcel(false);
    }
  };

  const handleCreateOfflineBooking = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token || !offlineSlotTarget) return;
    setOfflineSubmitting(true);
    setNotice(null);

    try {
      const selectedPkg = packages.find((p) => p.slug === offlineDraft.package_slug);
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/bookings/offline`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          is_block: false,
          preferred_date: offlineSlotTarget.date,
          time_slot: offlineSlotTarget.slot,
          full_name: offlineDraft.full_name,
          whatsapp: offlineDraft.whatsapp,
          city: offlineDraft.city,
          campus: offlineDraft.campus,
          package_slug: offlineDraft.package_slug,
          session_type: selectedPkg?.name || "Personal Packages",
          package_price: selectedPkg?.base_price ?? 275000,
          amount_paid: offlineDraft.amount_paid,
          payment_method: offlineDraft.payment_method,
          notes: offlineDraft.notes,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal mencatat booking offline." });
        return;
      }
      setOfflineSlotTarget(null);
      setOfflineDraft({
        full_name: "",
        whatsapp: "",
        city: "Yogyakarta",
        campus: "",
        package_slug: "personal-packages",
        amount_paid: 0,
        payment_method: "Cash",
        notes: "",
      });
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat mencatat booking offline." });
    } finally {
      setOfflineSubmitting(false);
    }
  };

  const handleBlockSlot = async (date: string, slot: "pagi" | "siang" | "sore") => {
    if (!token) return;
    setOfflineSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/bookings/offline`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          is_block: true,
          preferred_date: date,
          time_slot: slot,
          full_name: "Slot Ditutup Admin",
          notes: "Slot ditutup manual oleh admin (libur / jadwal offline).",
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: payload.message || "Gagal menutup slot." });
        return;
      }
      setNotice({ type: "ok", text: payload.message });
      await fetchDashboard(token);
    } catch {
      setNotice({ type: "err", text: "Gagal menghubungi server saat menutup slot." });
    } finally {
      setOfflineSubmitting(false);
    }
  };

  const handleEmptySlot = async (booking: AdminBooking) => {
    if (!token) return;
    const isBlock = booking.reference_code.startsWith("BLK-");
    if (isBlock) {
      await handleDeleteBooking(booking.id, booking.reference_code);
    } else {
      await handleUpdateBookingStatus(booking.id, "cancelled");
    }
  };

  const handleRequestPasswordReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setResetError("");
    setResetInfo("");
    setDevResetCode(null);
    setResetSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: resetEmail }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setResetError(payload.message || "Gagal mengirim kode reset password.");
        return;
      }
      setResetInfo(payload.message || "Kode reset 6 digit telah dikirim.");
      if (payload.dev_reset_code) {
        setDevResetCode(String(payload.dev_reset_code));
      }
      setAuthView("reset");
    } catch {
      setResetError("Gagal terhubung ke server. Pastikan backend Laravel berjalan.");
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleConfirmPasswordReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setResetError("");
    if (resetNewPassword !== resetConfirmPassword) {
      setResetError(
        isEn
          ? "New password and confirmation do not match."
          : "Password baru dan ulangi password tidak sama."
      );
      return;
    }
    setResetSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email: resetEmail,
          code: resetCode.trim(),
          password: resetNewPassword,
          password_confirmation: resetConfirmPassword,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setResetError(payload.message || "Gagal mengganti password.");
        return;
      }
      setLoginEmail(resetEmail);
      setLoginPassword("");
      setLoginError("");
      setLoginSuccessMsg(
        payload.message ||
          "Password berhasil diganti. Silakan masuk menggunakan password baru Anda."
      );
      setResetCode("");
      setResetNewPassword("");
      setResetConfirmPassword("");
      setDevResetCode(null);
      setAuthView("login");
    } catch {
      setResetError("Gagal terhubung ke server saat menyimpan password baru.");
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;
    setChangePwdError("");
    if (changePwdDraft.new_password !== changePwdDraft.new_password_confirmation) {
      setChangePwdError(
        isEn
          ? "New password and confirmation do not match."
          : "Password baru dan ulangi password tidak sama."
      );
      return;
    }
    setChangePwdSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/admin/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(changePwdDraft),
      });
      const payload = await res.json();
      if (!res.ok) {
        setChangePwdError(payload.message || "Gagal mengganti password.");
        return;
      }
      setShowChangePasswordModal(false);
      setChangePwdDraft({
        current_password: "",
        new_password: "",
        new_password_confirmation: "",
      });
      setNotice({
        type: "ok",
        text: payload.message || "Password admin berhasil diganti.",
      });
    } catch {
      setChangePwdError("Gagal menghubungi server saat mengganti password.");
    } finally {
      setChangePwdSubmitting(false);
    }
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#11100e] text-[#f7f3ec]">
        <p className="text-sm text-[#d4ae82]">Memeriksa sesi admin...</p>
      </div>
    );
  }

  // Login Screen (respects Light and Matte Dark Mode)
  if (!token || !admin) {
    return (
      <div
        className={`flex min-h-screen flex-col items-center justify-center px-4 py-12 ${
          isDark ? "bg-[#1f2a44] text-[#f6f1e7]" : "bg-[#faf7f2] text-[#1f2a44]"
        }`}
      >
        <div
          className={`w-full max-w-md rounded-2xl border p-7 sm:p-8 ${
            isDark
              ? "border-[#38496e] bg-[#273554] text-[#f6f1e7]"
              : "border-[#e8dcc8] bg-white text-[#1f2a44]"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <KaviaApertureMark
                className={`h-8 w-8 ${isDark ? "text-[#d6b287]" : "text-[#7a5329]"}`}
              />
              <div>
                <p className="font-sans tracking-tight tabular-nums text-2xl font-semibold">
                  Kavia Grads. Admin
                </p>
                <p className={`text-xs ${isDark ? "text-[#c7bfb3]" : "text-[#524c44]"}`}>
                  {isEn
                    ? "Reservation, Catalog & Finance Panel"
                    : "Panel Manajemen Reservasi, Katalog & Keuangan"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                isDark
                  ? "border-[#38496e] bg-[#1b253c] text-[#c6a75e] hover:border-[#c6a75e]"
                  : "border-[#e8dcc8] bg-[#faf7f2] text-[#1f2a44] hover:border-[#c6a75e]"
              }`}
            >
              {isDark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
            </button>
          </div>

          {authView === "login" && (
            <form onSubmit={handleLogin} className="mt-7 space-y-4">
              {loginSuccessMsg && (
                <div
                  role="status"
                  className="rounded-xl border border-[#15803d] bg-[#dcfce7] px-3.5 py-2.5 text-xs font-medium text-[#14532d]"
                >
                  {loginSuccessMsg}
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-email"
                  className={`block text-xs font-semibold uppercase tracking-[0.14em] ${
                    isDark ? "text-[#d6b287]" : "text-[#7a5329]"
                  }`}
                >
                  Email Admin
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@kaviagraduation.id"
                  className="theme-input mt-2 min-h-[46px] w-full rounded-xl border px-3.5 text-base"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="admin-password"
                    className={`block text-xs font-semibold uppercase tracking-[0.14em] ${
                      isDark ? "text-[#d6b287]" : "text-[#7a5329]"
                    }`}
                  >
                    {isEn ? "Password" : "Kata Sandi"}
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    className={`text-xs font-semibold hover:underline ${
                      isDark ? "text-[#c6a75e]" : "text-[#7a5329]"
                    }`}
                  >
                    {showLoginPassword
                      ? isEn ? "Hide" : "Sembunyikan"
                      : isEn ? "Show" : "Lihat"}
                  </button>
                </div>
                <input
                  id="admin-password"
                  type={showLoginPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder={isEn ? "Enter admin password" : "Masukkan kata sandi admin"}
                  className="theme-input mt-2 min-h-[46px] w-full rounded-xl border px-3.5 text-base"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(loginEmail || "admin@kaviagraduation.id");
                    setResetError("");
                    setResetInfo("");
                    setDevResetCode(null);
                    setLoginSuccessMsg("");
                    setAuthView("forgot");
                  }}
                  className={`text-xs font-semibold hover:underline ${
                    isDark ? "text-[#c6a75e]" : "text-[#7a5329]"
                  }`}
                >
                  {isEn ? "Forgot Password?" : "Lupa Password?"}
                </button>
              </div>

              {loginError && (
                <div
                  role="alert"
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    isDark
                      ? "border-[#c9886b] bg-[#33231e] text-[#ffd6c9]"
                      : "border-[#dc2626] bg-[#fee2e2] text-[#7f1d1d]"
                  }`}
                >
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loginSubmitting}
                className={`mt-1 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl px-5 text-sm font-semibold transition-colors disabled:opacity-60 ${
                  isDark
                    ? "bg-[#c6a75e] text-[#1f2a44] hover:bg-[#d4b874]"
                    : "bg-[#1f2a44] text-[#faf7f2] hover:bg-[#2a3859]"
                }`}
              >
                {loginSubmitting
                  ? isEn ? "Verifying..." : "Memverifikasi..."
                  : isEn ? "Sign In" : "Masuk Dashboard"}
              </button>
            </form>
          )}

          {authView === "forgot" && (
            <form onSubmit={handleRequestPasswordReset} className="mt-7 space-y-4">
              <div>
                <h2 className="text-lg font-bold">
                  {isEn ? "Reset Admin Password" : "Lupa Password Admin"}
                </h2>
                <p className={`mt-1 text-xs leading-relaxed ${isDark ? "text-[#c8d1e0]" : "text-[#4e5b73]"}`}>
                  {isEn
                    ? "Step 1: Enter your admin email to get a 6-digit verification code."
                    : "Langkah 1: Masukkan email admin Anda untuk mendapatkan kode verifikasi 6 angka."}
                </p>
              </div>

              <div>
                <label
                  htmlFor="reset-email"
                  className={`block text-xs font-semibold uppercase tracking-[0.14em] ${
                    isDark ? "text-[#d6b287]" : "text-[#7a5329]"
                  }`}
                >
                  Email Admin
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="admin@kaviagraduation.id"
                  className="theme-input mt-2 min-h-[46px] w-full rounded-xl border px-3.5 text-base"
                />
              </div>

              {resetError && (
                <div
                  role="alert"
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    isDark
                      ? "border-[#c9886b] bg-[#33231e] text-[#ffd6c9]"
                      : "border-[#dc2626] bg-[#fee2e2] text-[#7f1d1d]"
                  }`}
                >
                  {resetError}
                </div>
              )}

              <button
                type="submit"
                disabled={resetSubmitting}
                className={`inline-flex min-h-[46px] w-full items-center justify-center rounded-xl px-5 text-sm font-semibold transition-colors disabled:opacity-60 ${
                  isDark
                    ? "bg-[#c6a75e] text-[#1f2a44] hover:bg-[#d4b874]"
                    : "bg-[#1f2a44] text-[#faf7f2] hover:bg-[#2a3859]"
                }`}
              >
                {resetSubmitting
                  ? isEn ? "Sending Code..." : "Mengirim Kode..."
                  : isEn ? "Send 6-Digit Reset Code" : "Kirim Kode Reset 6 Angka"}
              </button>

              <button
                type="button"
                onClick={() => setAuthView("login")}
                className={`inline-flex min-h-[42px] w-full items-center justify-center rounded-xl border text-xs font-semibold ${
                  isDark
                    ? "border-[#38496e] text-[#c8d1e0]"
                    : "border-[#e8dcc8] text-[#4e5b73]"
                }`}
              >
                &larr; {isEn ? "Back to Login" : "Kembali ke Halaman Masuk"}
              </button>
            </form>
          )}

          {authView === "reset" && (
            <form onSubmit={handleConfirmPasswordReset} className="mt-7 space-y-4">
              <div>
                <h2 className="text-lg font-bold">
                  {isEn ? "Create New Password" : "Buat Password Baru"}
                </h2>
                <p className={`mt-1 text-xs leading-relaxed ${isDark ? "text-[#c8d1e0]" : "text-[#4e5b73]"}`}>
                  {resetInfo ||
                    (isEn
                      ? "Step 2: Enter the 6-digit code and your new password."
                      : "Langkah 2: Masukkan kode 6 angka dan password baru Anda.")}
                </p>
              </div>

              {devResetCode && (
                <div className="rounded-xl border border-[#c6a75e] bg-[#faf7f2] px-3.5 py-2.5 text-xs text-[#1f2a44]">
                  <p className="font-semibold text-[#7a5329]">
                    {isEn ? "Local Verification Code:" : "Kode Verifikasi (Mode Lokal):"}
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold tracking-[0.2em] text-[#1f2a44]">
                    {devResetCode}
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="reset-code"
                  className={`block text-xs font-semibold uppercase tracking-[0.14em] ${
                    isDark ? "text-[#d6b287]" : "text-[#7a5329]"
                  }`}
                >
                  {isEn ? "6-Digit Verification Code" : "Kode Verifikasi (6 Angka)"}
                </label>
                <input
                  id="reset-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="Contoh: 123456"
                  className="theme-input mt-2 min-h-[46px] w-full rounded-xl border px-3.5 font-mono text-base tracking-[0.2em]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="reset-new-password"
                    className={`block text-xs font-semibold uppercase tracking-[0.14em] ${
                      isDark ? "text-[#d6b287]" : "text-[#7a5329]"
                    }`}
                  >
                    {isEn ? "New Password (min 8 chars)" : "Password Baru (min. 8 huruf/angka)"}
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((prev) => !prev)}
                    className={`text-xs font-semibold hover:underline ${
                      isDark ? "text-[#c6a75e]" : "text-[#7a5329]"
                    }`}
                  >
                    {showResetPassword
                      ? isEn ? "Hide" : "Sembunyikan"
                      : isEn ? "Show" : "Lihat"}
                  </button>
                </div>
                <input
                  id="reset-new-password"
                  type={showResetPassword ? "text" : "password"}
                  minLength={8}
                  required
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  placeholder={isEn ? "Enter new password" : "Ketik password baru"}
                  className="theme-input mt-2 min-h-[46px] w-full rounded-xl border px-3.5 text-base"
                />
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className={`block text-xs font-semibold uppercase tracking-[0.14em] ${
                    isDark ? "text-[#d6b287]" : "text-[#7a5329]"
                  }`}
                >
                  {isEn ? "Repeat New Password" : "Ulangi Password Baru"}
                </label>
                <input
                  id="reset-confirm-password"
                  type={showResetPassword ? "text" : "password"}
                  minLength={8}
                  required
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  placeholder={isEn ? "Type new password again" : "Ketik ulang password baru"}
                  className="theme-input mt-2 min-h-[46px] w-full rounded-xl border px-3.5 text-base"
                />
              </div>

              {resetError && (
                <div
                  role="alert"
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    isDark
                      ? "border-[#c9886b] bg-[#33231e] text-[#ffd6c9]"
                      : "border-[#dc2626] bg-[#fee2e2] text-[#7f1d1d]"
                  }`}
                >
                  {resetError}
                </div>
              )}

              <button
                type="submit"
                disabled={resetSubmitting}
                className={`inline-flex min-h-[46px] w-full items-center justify-center rounded-xl px-5 text-sm font-semibold transition-colors disabled:opacity-60 ${
                  isDark
                    ? "bg-[#c6a75e] text-[#1f2a44] hover:bg-[#d4b874]"
                    : "bg-[#1f2a44] text-[#faf7f2] hover:bg-[#2a3859]"
                }`}
              >
                {resetSubmitting
                  ? isEn ? "Saving..." : "Menyimpan..."
                  : isEn ? "Save New Password" : "Simpan Password Baru"}
              </button>

              <button
                type="button"
                onClick={() => setAuthView("forgot")}
                className={`inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border text-xs font-semibold ${
                  isDark
                    ? "border-[#38496e] text-[#c8d1e0]"
                    : "border-[#e8dcc8] text-[#4e5b73]"
                }`}
              >
                {isEn ? "Request a new code" : "Minta kode verifikasi ulang"}
              </button>
            </form>
          )}

          <div
            className={`mt-6 border-t pt-4 text-center ${
              isDark ? "border-[#3e3933]" : "border-[#e4ddd3]"
            }`}
          >
            <Link
              href="/"
              className={`text-xs font-medium hover:underline ${
                isDark ? "text-[#c7bfb3]" : "text-[#524c44]"
              }`}
            >
              {isEn
                ? "Back to Kavia Graduation Website"
                : "Kembali ke Halaman Utama Kavia Graduation"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sidebarGroups: {
    groupLabel: string;
    items: { key: AdminSection; label: string; badge?: number }[];
  }[] = [
    {
      groupLabel: isEn ? "Operations" : "Operasional",
      items: [
        { key: "overview", label: isEn ? "Overview" : "Ringkasan" },
        {
          key: "bookings",
          label: isEn ? "Bookings" : "Reservasi",
          badge: metrics?.pending_bookings || 0,
        },
        { key: "schedule", label: isEn ? "Schedule & Slots" : "Jadwal & Slot" },
      ],
    },
    {
      groupLabel: isEn ? "Finance" : "Keuangan",
      items: [
        {
          key: "finance",
          label: isEn ? "Financial Report" : "Laporan Keuangan",
        },
      ],
    },
    {
      groupLabel: isEn ? "Catalog" : "Katalog",
      items: [
        { key: "packages", label: isEn ? "Packages & Pricing" : "Paket & Harga" },
        { key: "portfolio", label: isEn ? "Portfolio Gallery" : "Portofolio Galeri" },
      ],
    },
  ];

  const selectSection = (sec: AdminSection) => {
    setActiveSection(sec);
    setMobileMoreOpen(false);
    setNotice(null);
  };

  const draftTotalBill = Math.max(
    0,
    (Number(paymentDraft.package_price) || 0) +
      (Number(paymentDraft.addon_amount) || 0) -
      (Number(paymentDraft.discount_amount) || 0)
  );

  return (
    <div className="flex min-h-screen bg-[#f7f3ec] text-[#181614]">
      {/* Desktop Classic Left Sidebar Navigation (hidden on mobile; mobile uses bottom app bar) */}
      <aside
        aria-label="Navigasi panel admin"
        className="theme-admin-sidebar hidden w-64 shrink-0 flex-col border-r lg:flex"
      >
        <div
          className={`flex items-center justify-between border-b px-5 py-5 ${
            isDark ? "border-[#2e3d5e]" : "border-[#e8dcc8]"
          }`}
        >
          <div className="flex items-center gap-3">
            <KaviaApertureMark
              className={`h-7 w-7 ${isDark ? "text-[#c6a75e]" : "text-[#1f2a44]"}`}
            />
            <div>
              <p className="font-sans tracking-tight text-xl font-bold leading-none">
                Kavia Grads.
              </p>
              <p
                className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${
                  isDark ? "text-[#c6a75e]" : "text-[#8f7435]"
                }`}
              >
                Admin Panel
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {sidebarGroups.map((group) => (
            <div key={group.groupLabel}>
              <p
                className={`px-3 text-[10px] font-semibold uppercase tracking-[0.18em] ${
                  isDark ? "text-[#9c9489]" : "text-[#6f685f]"
                }`}
              >
                {group.groupLabel}
              </p>
              <ul className="mt-2 space-y-1">
                {group.items.map((item) => {
                  const active = activeSection === item.key;
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => selectSection(item.key)}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 text-left text-sm font-medium transition-colors ${
                          active
                            ? isDark
                              ? "bg-[#24314f] text-[#c6a75e] ring-1 ring-inset ring-[#c6a75e]/45"
                              : "bg-[#f3ece0] text-[#1f2a44] ring-1 ring-inset ring-[#e8dcc8]"
                            : isDark
                              ? "text-[#c8d1e0] hover:bg-[#1f2a44] hover:text-[#f6f1e7]"
                              : "text-[#4e5b73] hover:bg-[#faf7f2] hover:text-[#1f2a44]"
                        }`}
                      >
                        <span>{item.label}</span>
                        {typeof item.badge === "number" && item.badge > 0 && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              active
                                ? isDark
                                  ? "bg-[#d4ae82] text-[#11100e]"
                                  : "bg-[#7a5329] text-white"
                                : isDark
                                  ? "bg-[#2a2621] text-[#d4ae82]"
                                  : "bg-[#efe9df] text-[#7a5329]"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className={`border-t p-4 ${isDark ? "border-[#2a2621]" : "border-[#e4ddd3]"}`}>
          <p className="truncate text-xs font-medium">{admin.name}</p>
          <p className={`truncate text-[11px] ${isDark ? "text-[#9c9489]" : "text-[#6f685f]"}`}>
            {admin.email}
          </p>
          <div className="mt-3 flex flex-col gap-2">
            <Link
              href="/"
              className={`flex min-h-[40px] items-center justify-center rounded-xl border text-xs font-semibold ${
                isDark
                  ? "border-[#3a342c] text-[#d4ae82] hover:border-[#d4ae82]"
                  : "border-[#d8cfc2] text-[#7a5329] hover:border-[#7a5329]"
              }`}
            >
              {isEn ? "View Public Website" : "Lihat Website Publik"}
            </Link>
            <button
              type="button"
              onClick={() => {
                setChangePwdError("");
                setShowChangePasswordModal(true);
              }}
              className={`flex min-h-[40px] items-center justify-center rounded-xl border text-xs font-semibold ${
                isDark
                  ? "border-[#38496e] text-[#c8d1e0] hover:border-[#c6a75e]"
                  : "border-[#d8cfc2] text-[#1f2a44] hover:border-[#7a5329]"
              }`}
            >
              {isEn ? "Change Password" : "Ganti Password"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className={`flex min-h-[40px] items-center justify-center rounded-xl text-xs font-semibold ${
                isDark
                  ? "bg-[#d4ae82] text-[#11100e] hover:bg-[#c59b6b]"
                  : "bg-[#181614] text-[#f7f3ec] hover:bg-[#2c2823]"
              }`}
            >
              {isEn ? "Sign Out" : "Keluar"}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (Compact 1-Row App Header on Mobile with iOS Safe-Area, Full Toolbar on Desktop) */}
        <header
          className="sticky top-0 z-30 border-b border-[#ded6ca] bg-white px-4 pb-3 sm:px-6"
          style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <KaviaApertureMark
                className={`h-7 w-7 shrink-0 lg:hidden ${
                  isDark ? "text-[#c6a75e]" : "text-[#1f2a44]"
                }`}
              />
              <div className="min-w-0">
                <h1 className="truncate font-sans tracking-tight tabular-nums text-base font-bold leading-tight text-[#181614] sm:text-2xl">
                  {isEn ? SECTION_TITLES[activeSection].titleEn : SECTION_TITLES[activeSection].titleId}
                </h1>
                <p className="truncate text-[11px] leading-snug text-[#524c44] sm:text-xs">
                  {isEn ? SECTION_TITLES[activeSection].subtitleEn : SECTION_TITLES[activeSection].subtitleId}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div
                role="group"
                aria-label={isEn ? "Language switcher" : "Pilihan bahasa"}
                className={`hidden min-h-[44px] items-center rounded-xl border p-1 text-xs font-semibold sm:inline-flex ${
                  isDark
                    ? "border-[#38496e] bg-[#24314f]"
                    : "border-[#e8dcc8] bg-[#faf7f2]"
                }`}
              >
                <button
                  type="button"
                  aria-pressed={!isEn}
                  onClick={() => setLang("id")}
                  className={`min-h-[34px] rounded-lg px-3 transition-colors ${
                    !isEn
                      ? isDark
                        ? "bg-[#c6a75e] text-[#1f2a44]"
                        : "bg-[#1f2a44] text-[#faf7f2]"
                      : isDark
                        ? "text-[#c8d1e0]"
                        : "text-[#4e5b73]"
                  }`}
                >
                  ID
                </button>
                <button
                  type="button"
                  aria-pressed={isEn}
                  onClick={() => setLang("en")}
                  className={`min-h-[34px] rounded-lg px-3 transition-colors ${
                    isEn
                      ? isDark
                        ? "bg-[#c6a75e] text-[#1f2a44]"
                        : "bg-[#1f2a44] text-[#faf7f2]"
                      : isDark
                        ? "text-[#c8d1e0]"
                        : "text-[#4e5b73]"
                  }`}
                >
                  EN
                </button>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? (isEn ? "Switch to light theme" : "Ganti ke tema terang") : (isEn ? "Switch to dark theme" : "Ganti ke tema gelap")}
                className={`inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors sm:h-auto sm:min-h-[44px] sm:w-auto sm:px-3 ${
                  isDark
                    ? "border-[#38496e] bg-[#1b253c] text-[#c6a75e] hover:border-[#c6a75e]"
                    : "border-[#e8dcc8] bg-[#faf7f2] text-[#1f2a44] hover:border-[#c6a75e]"
                }`}
              >
                {isDark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
                <span className="hidden sm:inline">
                  {isDark
                    ? isEn ? "Light" : "Terang"
                    : isEn ? "Dark" : "Gelap"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => fetchDashboard(token)}
                aria-label={isEn ? "Refresh data" : "Muat ulang data"}
                className={`inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors sm:h-auto sm:min-h-[44px] sm:w-auto sm:px-3.5 ${
                  isDark
                    ? "border-[#38496e] bg-[#1b253c] text-[#f6f1e7] hover:border-[#c6a75e]"
                    : "border-[#e8dcc8] bg-[#faf7f2] text-[#1f2a44] hover:border-[#c6a75e]"
                }`}
              >
                <RefreshIcon className="h-4 w-4" />
                <span className="hidden sm:inline">{isEn ? "Refresh" : "Refresh Data"}</span>
              </button>
              {activeSection === "finance" && (
                <button
                  type="button"
                  disabled={exportingExcel}
                  onClick={handleExportExcel}
                  className="hidden min-h-[44px] items-center rounded-lg bg-[#181614] px-4 text-xs font-semibold text-[#d4ae82] hover:bg-[#2a2621] disabled:opacity-60 sm:inline-flex"
                >
                  {exportingExcel
                    ? isEn ? "Preparing Excel..." : "Menyiapkan Excel..."
                    : isEn ? "Export Excel (.xlsx)" : "Ekspor Excel (.xlsx)"}
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-6 lg:pb-8">
          {notice && (
            <div
              role={notice.type === "err" ? "alert" : "status"}
              className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
                notice.type === "err"
                  ? "border-[#b91c1c] bg-[#fee2e2] text-[#7f1d1d]"
                  : "border-[#15803d] bg-[#dcfce7] text-[#14532d]"
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* SECTION 1: OVERVIEW */}
          {activeSection === "overview" && (
            <div className="space-y-5 sm:space-y-6">
              {/* Mobile Quick Actions for Everyday Admin Users (< lg) */}
              <div className="rounded-2xl border border-[#ded6ca] bg-white p-3.5 lg:hidden">
                <p className="text-xs font-bold text-[#181614]">
                  {isEn ? "Quick Menu (Tap what you need)" : "Menu Cepat (Ketuk yang ingin dikerjakan)"}
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => selectSection("bookings")}
                    className="min-h-[48px] rounded-xl border border-[#e8dcc8] bg-[#faf7f2] px-3 py-2 text-left transition-colors hover:border-[#c6a75e]"
                  >
                    <span className="block text-xs font-bold text-[#1f2a44]">
                      {isEn ? "Check Orders" : "Cek Pesanan Masuk"}
                    </span>
                    <span className="block text-[11px] text-[#524c44]">
                      {metrics?.pending_bookings ?? 0} {isEn ? "waiting" : "perlu dikonfirmasi"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectSection("schedule")}
                    className="min-h-[48px] rounded-xl border border-[#e8dcc8] bg-[#faf7f2] px-3 py-2 text-left transition-colors hover:border-[#c6a75e]"
                  >
                    <span className="block text-xs font-bold text-[#1f2a44]">
                      {isEn ? "Manage Schedule" : "Atur Jadwal & Slot"}
                    </span>
                    <span className="block text-[11px] text-[#524c44]">
                      {isEn ? "Offline booking / close" : "Catat offline / tutup slot"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectSection("finance")}
                    className="min-h-[48px] rounded-xl border border-[#e8dcc8] bg-[#faf7f2] px-3 py-2 text-left transition-colors hover:border-[#c6a75e]"
                  >
                    <span className="block text-xs font-bold text-[#1f2a44]">
                      {isEn ? "Cash & Finance" : "Catat Uang & Kas"}
                    </span>
                    <span className="block text-[11px] text-[#524c44]">
                      {isEn ? "Income, expense, Excel" : "Masuk, keluar, Excel"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileMoreOpen(true)}
                    className="min-h-[48px] rounded-xl border border-[#e8dcc8] bg-[#faf7f2] px-3 py-2 text-left transition-colors hover:border-[#c6a75e]"
                  >
                    <span className="block text-xs font-bold text-[#1f2a44]">
                      {isEn ? "Prices & Photos" : "Ubah Harga & Foto"}
                    </span>
                    <span className="block text-[11px] text-[#524c44]">
                      {isEn ? "Packages & gallery" : "Kelola paket & galeri"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <div className="rounded-2xl border border-[#ded6ca] bg-white p-3.5 sm:p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7a5329] sm:text-xs sm:tracking-[0.12em]">
                    {isEn ? "Total Order Value" : "Total Nilai Order"}
                  </p>
                  <p className="mt-1.5 font-sans tracking-tight tabular-nums text-lg font-bold text-[#181614] sm:mt-2 sm:text-3xl sm:font-semibold">
                    {formatRupiah(metrics?.gross_revenue ?? 0)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#524c44] sm:text-xs">
                    {metrics?.total_bookings ?? 0} {isEn ? "total bookings" : "total pesanan"}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#ded6ca] bg-white p-3.5 sm:p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#15803d] sm:text-xs sm:tracking-[0.12em]">
                    {isEn ? "Money Received" : "Uang Masuk"}
                  </p>
                  <p className="mt-1.5 font-sans tracking-tight tabular-nums text-lg font-bold text-[#181614] sm:mt-2 sm:text-3xl sm:font-semibold">
                    {formatRupiah(metrics?.total_collected ?? 0)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#524c44] sm:text-xs">
                    {isEn ? "DP & paid orders" : "DP dan pembayaran lunas"}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#ded6ca] bg-white p-3.5 sm:p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#b45309] sm:text-xs sm:tracking-[0.12em]">
                    {isEn ? "Unpaid Balance" : "Sisa Tagihan"}
                  </p>
                  <p className="mt-1.5 font-sans tracking-tight tabular-nums text-lg font-bold text-[#181614] sm:mt-2 sm:text-3xl sm:font-semibold">
                    {formatRupiah(metrics?.total_outstanding ?? 0)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#524c44] sm:text-xs">
                    {isEn ? "Not yet paid off" : "Belum dilunasi klien"}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#ded6ca] bg-white p-3.5 sm:p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7a5329] sm:text-xs sm:tracking-[0.12em]">
                    {isEn ? "Waiting Review" : "Perlu Konfirmasi"}
                  </p>
                  <p className="mt-1.5 font-sans tracking-tight tabular-nums text-lg font-bold text-[#181614] sm:mt-2 sm:text-3xl sm:font-semibold">
                    {metrics?.pending_bookings ?? 0}
                  </p>
                  <p className="mt-1 text-[11px] text-[#524c44] sm:text-xs">
                    {metrics?.confirmed_bookings ?? 0} {isEn ? "confirmed" : "fix"} · {metrics?.completed_bookings ?? 0} {isEn ? "done" : "selesai"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="rounded-2xl border border-[#ded6ca] bg-white p-4 sm:p-5 xl:col-span-8">
                  <div className="flex items-center justify-between border-b border-[#ede6dc] pb-3">
                    <h2 className="font-sans tracking-tight tabular-nums text-lg font-bold text-[#181614] sm:text-xl sm:font-semibold">
                      {isEn ? "Latest Bookings" : "Pesanan Terbaru"}
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectSection("bookings")}
                      className="text-xs font-semibold text-[#7a5329] hover:underline"
                    >
                      {isEn ? "See All" : "Lihat Semua"}
                    </button>
                  </div>
                  {bookings.length === 0 ? (
                    <p className="py-6 text-sm text-[#524c44]">Belum ada reservasi masuk.</p>
                  ) : (
                    <>
                      {/* Mobile-friendly Card List (easy to read without horizontal table scrolling) */}
                      <div className="mt-3 space-y-2.5 sm:hidden">
                        {allBookings.slice(0, 5).map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => selectSection("bookings")}
                            className="block w-full rounded-xl border border-[#e8dcc8] bg-[#faf7f2] p-3 text-left"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-[#1f2a44]">
                                {b.full_name}
                              </span>
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                                  PAYMENT_BADGE[b.payment_status].className
                                }`}
                              >
                                {isEn
                                  ? PAYMENT_BADGE[b.payment_status].labelEn
                                  : PAYMENT_BADGE[b.payment_status].labelId}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#4e5b73]">
                              {b.preferred_date} · {b.time_slot}
                            </p>
                            <div className="mt-1.5 flex items-center justify-between text-xs">
                              <span className="font-medium text-[#1f2a44]">{b.session_type}</span>
                              <span className="font-bold text-[#7a5329]">
                                {formatRupiah(b.total_bill)}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>

                      <div className="mt-3 hidden overflow-x-auto sm:block">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#ede6dc] text-[#524c44]">
                            <th className="py-2 pr-3 font-semibold">Kode</th>
                            <th className="py-2 pr-3 font-semibold">Klien</th>
                            <th className="py-2 pr-3 font-semibold">Jadwal</th>
                            <th className="py-2 pr-3 font-semibold">Tagihan</th>
                            <th className="py-2 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0eae1]">
                          {allBookings.slice(0, 6).map((b) => (
                            <tr key={b.id}>
                              <td className="py-2.5 pr-3 font-mono font-semibold text-[#7a5329]">
                                {b.reference_code}
                              </td>
                              <td className="py-2.5 pr-3">
                                <p className="font-semibold text-[#181614]">{b.full_name}</p>
                                <p className="text-[11px] text-[#524c44]">{b.session_type}</p>
                              </td>
                              <td className="py-2.5 pr-3 text-[#181614]">
                                {b.preferred_date} ({b.time_slot})
                              </td>
                              <td className="py-2.5 pr-3 font-semibold text-[#181614]">
                                {formatRupiah(b.total_bill)}
                              </td>
                              <td className="py-2.5">
                                <span
                                  className={`inline-block rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${
                                    STATUS_BADGE[b.status].className
                                  }`}
                                >
                                  {isEn ? STATUS_BADGE[b.status].labelEn : STATUS_BADGE[b.status].labelId}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    </>
                  )}
                </div>

                <div className="rounded-2xl border border-[#ded6ca] bg-white p-5 xl:col-span-4">
                  <h2 className="font-sans tracking-tight tabular-nums text-xl font-semibold text-[#181614]">
                    Aksi Cepat Admin
                  </h2>
                  <p className="mt-1 text-xs text-[#524c44]">
                    Pintasan operasional harian tim Kavia Graduation.
                  </p>
                  <div className="mt-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => selectSection("finance")}
                      className="flex min-h-[44px] w-full items-center justify-between rounded-xl bg-[#181614] px-4 text-xs font-semibold text-[#d4ae82] hover:bg-[#2a2621]"
                    >
                      <span>Buka Laporan Keuangan &amp; Ekspor Excel</span>
                      <span>&rarr;</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => selectSection("bookings")}
                      className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#cfc6b8] bg-white px-4 text-xs font-semibold text-[#181614] hover:border-[#7a5329]"
                    >
                      <span>Konfirmasi Reservasi &amp; Catat DP</span>
                      <span>&rarr;</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => selectSection("schedule")}
                      className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#cfc6b8] bg-white px-4 text-xs font-semibold text-[#181614] hover:border-[#7a5329]"
                    >
                      <span>Cek Jadwal &amp; Slot Terisi</span>
                      <span>&rarr;</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => selectSection("packages")}
                      className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#cfc6b8] bg-white px-4 text-xs font-semibold text-[#181614] hover:border-[#7a5329]"
                    >
                      <span>Ubah Pricelist Paket Resmi</span>
                      <span>&rarr;</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: BOOKINGS */}
          {activeSection === "bookings" && (
            <section>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchDashboard(token, statusFilter, searchQuery);
                }}
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setOfflineSlotTarget({
                        date: selectedScheduleDate,
                        slot: "pagi",
                      })
                    }
                    className={`min-h-[36px] rounded-xl px-3 text-xs font-semibold sm:min-h-[42px] sm:px-4 ${
                      isDark
                        ? "bg-[#c6a75e] text-[#1f2a44] hover:bg-[#d4b874]"
                        : "bg-[#1f2a44] text-[#faf7f2] hover:bg-[#2a3859]"
                    }`}
                  >
                    + {isEn ? "Add Booking" : "Tambah"}
                  </button>
                  {["all", "pending", "confirmed", "completed", "cancelled"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setStatusFilter(st);
                        fetchDashboard(token, st, searchQuery);
                      }}
                      className={`min-h-[36px] rounded-lg border px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] sm:min-h-[42px] sm:px-3.5 sm:text-xs ${
                        statusFilter === st
                          ? "border-[#7a5329] bg-[#7a5329] text-white"
                          : "border-[#cfc6b8] bg-white text-[#181614] hover:border-[#7a5329]"
                      }`}
                    >
                      {st === "all"
                        ? isEn ? "All" : "Semua"
                        : isEn
                          ? STATUS_BADGE[st as AdminBooking["status"]].labelEn
                          : STATUS_BADGE[st as AdminBooking["status"]].labelId}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari kode KV, nama, kampus..."
                    className="min-h-[44px] w-full rounded-lg border border-[#cfc6b8] bg-white px-3.5 text-sm text-[#181614] sm:w-64"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] rounded-lg bg-[#181614] px-4 text-xs font-semibold text-[#f7f3ec]"
                  >
                    Cari
                  </button>
                </div>
              </form>

              {loadingData ? (
                <p className="mt-6 text-sm text-[#524c44]">Memuat data reservasi...</p>
              ) : bookings.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-[#ded6ca] bg-white p-8 text-center">
                  <p className="text-base font-semibold text-[#181614]">
                    Belum ada reservasi pada filter ini.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {bookings.map((b) => {
                    const badge = STATUS_BADGE[b.status];
                    const payBadge = PAYMENT_BADGE[b.payment_status];
                    const busy = actionBusyId === b.id;
                    const isExpanded = expandedBookingId === b.id;
                    return (
                      <article
                        key={b.id}
                        className="rounded-2xl border border-[#ded6ca] bg-white p-4 sm:p-5"
                      >
                        {/* Essential Summary Always Visible (Compact & Easy to Scan) */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[10px] font-bold sm:text-[11px] ${badge.className}`}
                              >
                                {isEn ? badge.labelEn : badge.labelId}
                              </span>
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[10px] font-bold sm:text-[11px] ${payBadge.className}`}
                              >
                                {isEn ? payBadge.labelEn : payBadge.labelId}
                              </span>
                            </div>
                            <h2 className="mt-1.5 truncate font-sans tracking-tight text-lg font-bold text-[#181614] sm:text-xl">
                              {b.full_name}
                            </h2>
                            <p className="mt-0.5 text-xs font-medium text-[#4e5b73]">
                              {b.preferred_date} · {b.time_slot_label}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-[#524c44]">
                              {b.session_type}
                            </p>
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="text-[11px] font-medium text-[#524c44]">
                              {b.remaining_balance > 0
                                ? isEn ? "Remaining" : "Sisa Bayar"
                                : isEn ? "Total Paid" : "Total Lunas"}
                            </p>
                            <p className="font-sans tabular-nums text-base font-bold text-[#7a5329] sm:text-lg">
                              {formatRupiah(
                                b.remaining_balance > 0 ? b.remaining_balance : b.total_bill
                              )}
                            </p>
                          </div>
                        </div>

                        {/* Primary Tidy Action Row (3 clean aligned buttons) */}
                        <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-[#ede6dc] pt-3 sm:flex sm:flex-wrap sm:items-center">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => openPaymentModal(b)}
                            className="inline-flex min-h-[38px] items-center justify-center rounded-xl bg-[#c6a75e] px-2.5 text-xs font-semibold text-[#1f2a44] hover:bg-[#d4b874] sm:min-h-[40px] sm:px-4"
                          >
                            {isEn ? "Payment" : "Bayar"}
                          </button>

                          <a
                            href={formatWhatsAppLink(b.whatsapp, b.reference_code, b.full_name)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-[#15803d] bg-[#dcfce7] px-2.5 text-xs font-semibold text-[#14532d] hover:bg-[#bbf7d0] sm:min-h-[40px] sm:px-4"
                          >
                            WhatsApp
                          </a>

                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() =>
                              setExpandedBookingId(isExpanded ? null : b.id)
                            }
                            className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border px-2 text-xs font-semibold transition-colors sm:ml-auto sm:min-h-[40px] sm:px-4 ${
                              isExpanded
                                ? "border-[#1f2a44] bg-[#1f2a44] text-[#faf7f2]"
                                : "border-[#cfc6b8] bg-[#faf7f2] text-[#1f2a44] hover:border-[#7a5329]"
                            }`}
                          >
                            <span>
                              {isExpanded
                                ? isEn ? "Close" : "Tutup"
                                : isEn ? "Details" : "Detail"}
                            </span>
                            <span aria-hidden="true">{isExpanded ? "▴" : "▾"}</span>
                          </button>
                        </div>

                        {/* Collapsible Full Info & Secondary Actions */}
                        {isExpanded && (
                          <div className="mt-3 rounded-xl border border-[#e8dcc8] bg-[#faf7f2] p-3.5 text-xs">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <div>
                                <p className="text-[11px] font-semibold text-[#7a5329]">
                                  {isEn ? "Booking Code" : "Kode Booking"}
                                </p>
                                <p className="font-mono font-bold text-[#181614]">
                                  {b.reference_code}
                                </p>
                              </div>
                              <div>
                                <p className="text-[11px] font-semibold text-[#7a5329]">
                                  {isEn ? "Location / Campus" : "Lokasi / Kampus"}
                                </p>
                                <p className="font-medium text-[#181614]">
                                  {b.city} · {b.campus}
                                </p>
                              </div>
                              <div>
                                <p className="text-[11px] font-semibold text-[#7a5329]">
                                  {isEn ? "Contact" : "Kontak Klien"}
                                </p>
                                <p className="text-[#181614]">
                                  WA: {b.whatsapp}
                                </p>
                                <p className="truncate text-[#524c44]">{b.email}</p>
                              </div>
                              <div>
                                <p className="text-[11px] font-semibold text-[#7a5329]">
                                  {isEn ? "Billing Summary" : "Rincian Tagihan"}
                                </p>
                                <p className="tabular-nums text-[#181614]">
                                  Total: <strong>{formatRupiah(b.total_bill)}</strong> · Masuk:{" "}
                                  <strong>{formatRupiah(b.amount_paid)}</strong>
                                </p>
                                <p className="tabular-nums text-[#524c44]">
                                  Sisa: {formatRupiah(b.remaining_balance)}
                                </p>
                              </div>
                            </div>

                            {b.notes && (
                              <div className="mt-2.5 rounded-lg border border-[#e8dcc8] bg-white px-3 py-2 text-xs text-[#524c44]">
                                <span className="font-semibold text-[#181614]">Catatan: </span>
                                {b.notes}
                              </div>
                            )}

                            {/* Organized Secondary Actions */}
                            <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-[#e8dcc8] pt-3 sm:flex sm:flex-wrap sm:items-center">
                              {b.status !== "confirmed" && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleUpdateBookingStatus(b.id, "confirmed")}
                                  className="inline-flex min-h-[38px] items-center justify-center rounded-xl bg-[#1f2a44] px-3 text-xs font-semibold text-[#faf7f2] hover:bg-[#2a3859] disabled:opacity-50"
                                >
                                  {isEn ? "Confirm Order" : "Konfirmasi"}
                                </button>
                              )}

                              {b.status !== "completed" && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleUpdateBookingStatus(b.id, "completed")}
                                  className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-[#cfc6b8] bg-white px-3 text-xs font-semibold text-[#181614] hover:border-[#7a5329] disabled:opacity-50"
                                >
                                  {isEn ? "Mark Completed" : "Tandai Selesai"}
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setEditBookingModal(b);
                                  setEditBookingDraft({
                                    full_name: b.full_name,
                                    whatsapp: b.whatsapp,
                                    city: b.city,
                                    campus: b.campus,
                                    notes: b.notes || "",
                                  });
                                }}
                                className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-[#cfc6b8] bg-white px-3 text-xs font-semibold text-[#181614] hover:border-[#7a5329]"
                              >
                                {isEn ? "Edit Data" : "Ubah Data"}
                              </button>

                              {b.status !== "cancelled" && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleUpdateBookingStatus(b.id, "cancelled")}
                                  className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-[#b91c1c] bg-white px-3 text-xs font-semibold text-[#b91c1c] hover:bg-[#fee2e2] disabled:opacity-50"
                                >
                                  {isEn ? "Cancel Slot" : "Batal & Buka Slot"}
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteBooking(b.id, b.reference_code)}
                                className="col-span-2 inline-flex min-h-[38px] items-center justify-center rounded-xl border border-[#fca5a5] bg-[#fee2e2]/60 px-3 text-xs font-semibold text-[#7f1d1d] hover:bg-[#fee2e2] disabled:opacity-50 sm:col-span-1 sm:ml-auto"
                              >
                                {isEn ? "Delete Booking" : "Hapus Pesanan"}
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* SECTION 3: SCHEDULE & OFFLINE SLOT CONTROL */}
          {activeSection === "schedule" && (
            <section className="space-y-6">
              {/* Interactive Date Slot Controller */}
              <div className="rounded-2xl border border-[#ded6ca] bg-white p-5">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#ede6dc] pb-4">
                  <div>
                    <h2 className="font-sans tracking-tight tabular-nums text-2xl font-semibold text-[#181614]">
                      Atur Slot per Tanggal
                    </h2>
                    <p className="mt-0.5 text-xs text-[#524c44]">
                      Pilih tanggal untuk mencatat booking customer offline, menutup slot libur, atau mengosongkan kembali slot yang terisi.
                    </p>
                  </div>
                  <div>
                    <label
                      htmlFor="admin-schedule-date"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#7a5329]"
                    >
                      Pilih Tanggal
                    </label>
                    <input
                      id="admin-schedule-date"
                      type="date"
                      value={selectedScheduleDate}
                      onChange={(e) => setSelectedScheduleDate(e.target.value)}
                      className="mt-1 min-h-[44px] rounded-lg border border-[#cfc6b8] bg-white px-3.5 text-sm font-medium text-[#181614]"
                    />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                  {(["pagi", "siang", "sore"] as const).map((slotKey) => {
                    const activeOnDate = allBookings.find(
                      (b) =>
                        b.preferred_date === selectedScheduleDate &&
                        b.time_slot === slotKey &&
                        b.status !== "cancelled"
                    );
                    const slotTitle =
                      slotKey === "pagi"
                        ? "Pagi (07:00 - 10:00)"
                        : slotKey === "siang"
                          ? "Siang (11:00 - 14:00)"
                          : "Sore (15:00 - 18:00)";
                    return (
                      <div
                        key={slotKey}
                        className={`flex flex-col justify-between rounded-2xl border p-4 ${
                          activeOnDate
                            ? "border-[#d4ae82] bg-[#faf7f2]"
                            : "border-dashed border-[#cfc6b8] bg-white"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7a5329]">
                              {slotTitle}
                            </p>
                            <span
                              className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold ${
                                activeOnDate
                                  ? "bg-[#181614] text-[#d4ae82]"
                                  : "bg-[#dcfce7] text-[#14532d]"
                              }`}
                            >
                              {activeOnDate ? "Terisi / Terkunci" : "Kosong"}
                            </span>
                          </div>

                          {activeOnDate ? (
                            <div className="mt-3">
                              <p className="font-mono text-[11px] font-semibold text-[#7a5329]">
                                {activeOnDate.reference_code}
                              </p>
                              <p className="mt-0.5 text-base font-semibold text-[#181614]">
                                {activeOnDate.full_name}
                              </p>
                              <p className="text-xs text-[#524c44]">
                                {activeOnDate.session_type} · {activeOnDate.city} ({activeOnDate.campus})
                              </p>
                            </div>
                          ) : (
                            <p className="mt-3 text-xs text-[#524c44]">
                              Slot ini sedang terbuka di kalender publik. Anda bisa mencatat pesanan offline atau menutupnya.
                            </p>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#ede6dc] pt-3">
                          {activeOnDate ? (
                            <button
                              type="button"
                              disabled={actionBusyId === activeOnDate.id}
                              onClick={() => handleEmptySlot(activeOnDate)}
                              className="min-h-[42px] w-full rounded-lg border border-[#b91c1c] bg-white px-3 text-xs font-semibold text-[#b91c1c] hover:bg-[#fee2e2] disabled:opacity-50"
                            >
                              Kosongkan Slot Ini
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={offlineSubmitting}
                                onClick={() =>
                                  setOfflineSlotTarget({
                                    date: selectedScheduleDate,
                                    slot: slotKey,
                                  })
                                }
                                className="min-h-[42px] flex-1 rounded-lg bg-[#181614] px-3 text-xs font-semibold text-[#d4ae82] hover:bg-[#2a2621]"
                              >
                                Catat Booking Offline
                              </button>
                              <button
                                type="button"
                                disabled={offlineSubmitting}
                                onClick={() => handleBlockSlot(selectedScheduleDate, slotKey)}
                                className="min-h-[42px] rounded-lg border border-[#cfc6b8] bg-white px-3 text-xs font-semibold text-[#181614] hover:border-[#7a5329]"
                              >
                                Tutup Slot
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* All Upcoming Active Dates */}
              <div className="space-y-4">
                <h2 className="font-sans tracking-tight tabular-nums text-xl font-semibold text-[#181614]">
                  Semua Tanggal dengan Jadwal Aktif
                </h2>
                {scheduleByDate.length === 0 ? (
                  <div className="rounded-2xl border border-[#ded6ca] bg-white p-8 text-center text-sm text-[#524c44]">
                    Belum ada jadwal sesi aktif.
                  </div>
                ) : (
                  scheduleByDate.map(([dateStr, items]) => (
                    <div
                      key={dateStr}
                      className="rounded-2xl border border-[#ded6ca] bg-white p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ede6dc] pb-3">
                        <div>
                          <h3 className="font-sans tracking-tight tabular-nums text-2xl font-semibold text-[#181614]">
                            {dateStr}
                          </h3>
                          <span className="text-xs font-semibold text-[#7a5329]">
                            {items.length} / 3 slot terisi
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedScheduleDate(dateStr)}
                          className="min-h-[40px] rounded-lg border border-[#cfc6b8] px-3.5 text-xs font-semibold text-[#181614] hover:border-[#7a5329]"
                        >
                          Kelola Tanggal Ini
                        </button>
                      </div>
                      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                        {(["pagi", "siang", "sore"] as const).map((slotKey) => {
                          const found = items.find((i) => i.time_slot === slotKey);
                          const slotTitle =
                            slotKey === "pagi"
                              ? "Pagi (07:00 - 10:00)"
                              : slotKey === "siang"
                                ? "Siang (11:00 - 14:00)"
                                : "Sore (15:00 - 18:00)";
                          return (
                            <div
                              key={slotKey}
                              className={`flex flex-col justify-between rounded-xl border p-4 ${
                                found
                                  ? "border-[#d4ae82] bg-[#faf7f2]"
                                  : "border-dashed border-[#cfc6b8] bg-white"
                              }`}
                            >
                              <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#7a5329]">
                                  {slotTitle}
                                </p>
                                {found ? (
                                  <div className="mt-2">
                                    <p className="text-sm font-semibold text-[#181614]">
                                      {found.full_name}
                                    </p>
                                    <p className="text-xs text-[#524c44]">
                                      {found.session_type} · {found.city} ({found.campus})
                                    </p>
                                    <p className="mt-1 font-mono text-[11px] font-semibold text-[#7a5329]">
                                      {found.reference_code} · {isEn ? STATUS_BADGE[found.status].labelEn : STATUS_BADGE[found.status].labelId}
                                    </p>
                                  </div>
                                ) : (
                                  <p className="mt-2 text-xs text-[#524c44]">
                                    Slot kosong (tersedia).
                                  </p>
                                )}
                              </div>
                              {found && (
                                <button
                                  type="button"
                                  disabled={actionBusyId === found.id}
                                  onClick={() => handleEmptySlot(found)}
                                  className="mt-3 min-h-[38px] w-full rounded-lg border border-[#b91c1c] bg-white px-2.5 text-[11px] font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
                                >
                                  Kosongkan Slot
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* SECTION 4: FINANCIAL REPORT & EXCEL EXPORT */}
          {activeSection === "finance" && (
            <section className="space-y-6">
              {/* Filter & Export Bar */}
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[#ded6ca] bg-white p-5">
                <div className="flex flex-wrap items-end gap-4">
                  <div>
                    <label
                      htmlFor="finance-month"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#7a5329]"
                    >
                      Periode Bulan Sesi
                    </label>
                    <select
                      id="finance-month"
                      value={financeMonth}
                      onChange={(e) => setFinanceMonth(e.target.value)}
                      className="mt-1.5 min-h-[44px] rounded-lg border border-[#cfc6b8] bg-white px-3.5 text-sm text-[#181614]"
                    >
                      <option value="all">Semua Periode</option>
                      {availableMonths.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="finance-pay-status"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#7a5329]"
                    >
                      Status Pembayaran
                    </label>
                    <select
                      id="finance-pay-status"
                      value={financePaymentFilter}
                      onChange={(e) => setFinancePaymentFilter(e.target.value)}
                      className="mt-1.5 min-h-[44px] rounded-lg border border-[#cfc6b8] bg-white px-3.5 text-sm text-[#181614]"
                    >
                      <option value="all">Semua Status Bayar</option>
                      <option value="unpaid">Belum Bayar</option>
                      <option value="dp_paid">DP Masuk</option>
                      <option value="paid">Lunas</option>
                      <option value="refunded">Refund</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={exportingExcel}
                  onClick={handleExportExcel}
                  className="inline-flex min-h-[44px] items-center rounded-lg bg-[#181614] px-5 text-xs font-semibold uppercase tracking-[0.1em] text-[#d4ae82] hover:bg-[#2a2621] disabled:opacity-60"
                >
                  {exportingExcel
                    ? "Membuat File .xlsx..."
                    : "Unduh Laporan Excel (.xlsx)"}
                </button>
              </div>

              {/* Financial Summary Cards (4-card complete Net Profit Recap) */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-[#ded6ca] bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#15803d]">
                    {isEn ? "Total Income" : "Total Pemasukan"}
                  </p>
                  <p className="mt-2 font-sans tracking-tight tabular-nums text-2xl font-bold text-[#181614]">
                    {formatRupiah(financeTotals.collected + manualFinanceTotals.income)}
                  </p>
                  <p className="mt-1 text-xs text-[#524c44]">
                    Booking {formatRupiah(financeTotals.collected)} + Manual {formatRupiah(manualFinanceTotals.income)}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#ded6ca] bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#b91c1c]">
                    {isEn ? "Total Expenses" : "Total Pengeluaran"}
                  </p>
                  <p className="mt-2 font-sans tracking-tight tabular-nums text-2xl font-bold text-[#181614]">
                    {formatRupiah(manualFinanceTotals.expense)}
                  </p>
                  <p className="mt-1 text-xs text-[#524c44]">
                    {isEn ? "Operational expenses" : "Biaya operasional tercatat"}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#ded6ca] bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7a5329]">
                    {isEn ? "Net Balance / Profit" : "Saldo / Laba Bersih"}
                  </p>
                  <p className="mt-2 font-sans tracking-tight tabular-nums text-2xl font-bold text-[#181614]">
                    {formatRupiah(
                      financeTotals.collected +
                        manualFinanceTotals.income -
                        manualFinanceTotals.expense
                    )}
                  </p>
                  <p className="mt-1 text-xs text-[#524c44]">
                    {isEn ? "Total income minus expenses" : "Total pemasukan dikurangi pengeluaran"}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#ded6ca] bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#b45309]">
                    {isEn ? "Remaining Balance" : "Sisa Tagihan Belum Dibayar"}
                  </p>
                  <p className="mt-2 font-sans tracking-tight tabular-nums text-2xl font-bold text-[#181614]">
                    {formatRupiah(financeTotals.outstanding)}
                  </p>
                  <p className="mt-1 text-xs text-[#524c44]">
                    {isEn ? "From active bookings" : `Dari ${financeTotals.activeCount} sesi aktif`}
                  </p>
                </div>
              </div>

              {/* Manual Income & Expense Cashbook Panel */}
              <div className="rounded-2xl border border-[#ded6ca] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ede6dc] pb-4">
                  <div>
                    <h2 className="font-sans tracking-tight text-xl font-bold text-[#181614]">
                      {isEn
                        ? "Manual Income & Expenses (Cashbook)"
                        : "Pemasukan & Pengeluaran Manual (Kas Operasional)"}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#524c44]">
                      {isEn
                        ? "Record transport, venue tickets, editor fees, or extra cash income so your net recap & Excel stay complete."
                        : "Catat bensin, parkir, sewa venue, fee fotografer/editor, atau pemasukan tambahan agar rekap & file Excel langsung lengkap."}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openCreateFinanceEntry("income")}
                      className="min-h-[44px] rounded-xl border border-[#15803d] bg-[#dcfce7] px-4 text-xs font-semibold text-[#14532d] hover:bg-[#bbf7d0]"
                    >
                      + {isEn ? "Add Income" : "Catat Pemasukan"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreateFinanceEntry("expense")}
                      className="min-h-[44px] rounded-xl border border-[#b91c1c] bg-[#fee2e2] px-4 text-xs font-semibold text-[#7f1d1d] hover:bg-[#fecaca]"
                    >
                      + {isEn ? "Add Expense" : "Catat Pengeluaran"}
                    </button>
                  </div>
                </div>

                {filteredFinanceEntries.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[#524c44]">
                    {isEn
                      ? "No manual income or expenses recorded in this period yet."
                      : "Belum ada catatan pemasukan atau pengeluaran manual pada periode ini."}
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#ded6ca] bg-[#faf7f2] text-[#524c44]">
                          <th className="px-3 py-2.5 font-semibold">{isEn ? "Date" : "Tanggal"}</th>
                          <th className="px-3 py-2.5 font-semibold">{isEn ? "Type" : "Jenis"}</th>
                          <th className="px-3 py-2.5 font-semibold">{isEn ? "Category & Description" : "Kategori & Keterangan"}</th>
                          <th className="px-3 py-2.5 font-semibold">{isEn ? "Method" : "Metode"}</th>
                          <th className="px-3 py-2.5 text-right font-semibold">{isEn ? "Amount" : "Nominal"}</th>
                          <th className="px-3 py-2.5 text-right font-semibold">{isEn ? "Actions" : "Aksi"}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0eae1]">
                        {filteredFinanceEntries.map((entry) => (
                          <tr key={entry.id} className="hover:bg-[#faf7f2]">
                            <td className="px-3 py-3 font-medium text-[#181614]">
                              {entry.entry_date}
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`inline-block rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${
                                  entry.type === "income"
                                    ? "border-[#15803d] bg-[#dcfce7] text-[#14532d]"
                                    : "border-[#b91c1c] bg-[#fee2e2] text-[#7f1d1d]"
                                }`}
                              >
                                {entry.type === "income"
                                  ? isEn ? "Income" : "Pemasukan"
                                  : isEn ? "Expense" : "Pengeluaran"}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <p className="font-semibold text-[#181614]">{entry.title}</p>
                              <p className="text-[11px] text-[#524c44]">
                                {entry.category}{entry.notes ? ` · ${entry.notes}` : ""}
                              </p>
                            </td>
                            <td className="px-3 py-3 text-[#524c44]">
                              {entry.payment_method || "-"}
                            </td>
                            <td
                              className={`px-3 py-3 text-right font-semibold tabular-nums ${
                                entry.type === "income" ? "text-[#15803d]" : "text-[#b91c1c]"
                              }`}
                            >
                              {entry.type === "income" ? "+" : "-"} {formatRupiah(entry.amount)}
                            </td>
                            <td className="px-3 py-3 text-right">
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditFinanceEntry(entry)}
                                  className="min-h-[34px] rounded-lg border border-[#cfc6b8] px-2.5 text-[11px] font-semibold text-[#181614] hover:border-[#7a5329]"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  disabled={actionBusyId === entry.id}
                                  onClick={() => handleDeleteFinanceEntry(entry.id, entry.title)}
                                  className="min-h-[34px] rounded-lg border border-[#b91c1c] px-2.5 text-[11px] font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
                                >
                                  {isEn ? "Delete" : "Hapus"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Detailed Financial Ledger Table */}
              <div className="rounded-2xl border border-[#ded6ca] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ede6dc] pb-3">
                  <h2 className="font-sans tracking-tight tabular-nums text-xl font-semibold text-[#181614]">
                    Rincian Transaksi Keuangan
                  </h2>
                  <p className="text-xs text-[#524c44]">
                    {isEn
                      ? "Excel includes 3 sheets: Booking Ledger, Manual Cashbook (Income & Expenses), & Net Profit Recap."
                      : "File Excel mencakup 3 sheet: Laporan Keuangan, Kas Manual (Pemasukan & Pengeluaran), & Rekap Laba Bersih."}
                  </p>
                </div>

                {filteredFinanceRows.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#524c44]">
                    Tidak ada transaksi keuangan pada filter periode ini.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[920px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#ded6ca] bg-[#faf7f2] text-[#524c44]">
                          <th className="px-3 py-2.5 font-semibold">Kode &amp; Tgl</th>
                          <th className="px-3 py-2.5 font-semibold">Klien &amp; Paket</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Harga Paket</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Add-on</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Total Tagihan</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Uang Masuk</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Sisa</th>
                          <th className="px-3 py-2.5 font-semibold">Status Bayar</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0eae1]">
                        {filteredFinanceRows.map((b) => (
                          <tr key={b.id} className="hover:bg-[#faf7f2]">
                            <td className="px-3 py-3">
                              <p className="font-mono font-semibold text-[#7a5329]">
                                {b.reference_code}
                              </p>
                              <p className="text-[11px] text-[#524c44]">{b.preferred_date}</p>
                            </td>
                            <td className="px-3 py-3">
                              <p className="font-semibold text-[#181614]">{b.full_name}</p>
                              <p className="text-[11px] text-[#524c44]">
                                {b.session_type} · {b.city}
                              </p>
                            </td>
                            <td className="px-3 py-3 text-right font-medium">
                              {formatRupiah(b.package_price)}
                            </td>
                            <td className="px-3 py-3 text-right font-medium">
                              {formatRupiah(b.addon_amount)}
                            </td>
                            <td className="px-3 py-3 text-right font-semibold text-[#181614]">
                              {formatRupiah(b.total_bill)}
                            </td>
                            <td className="px-3 py-3 text-right font-semibold text-[#15803d]">
                              {formatRupiah(b.amount_paid)}
                            </td>
                            <td className="px-3 py-3 text-right font-semibold text-[#b45309]">
                              {formatRupiah(b.remaining_balance)}
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`inline-block rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${
                                  PAYMENT_BADGE[b.payment_status].className
                                }`}
                              >
                                {isEn ? PAYMENT_BADGE[b.payment_status].labelEn : PAYMENT_BADGE[b.payment_status].labelId}
                              </span>
                              {b.payment_method && (
                                <p className="mt-0.5 text-[10px] text-[#524c44]">
                                  {b.payment_method}
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => openPaymentModal(b)}
                                className="inline-flex min-h-[36px] items-center rounded-lg border border-[#181614] px-3 text-[11px] font-semibold text-[#181614] hover:bg-[#181614] hover:text-[#f7f3ec]"
                              >
                                Update Bayar
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* SECTION 5: PACKAGES (FULL CRUD) */}
          {activeSection === "packages" && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#524c44]">
                  {isEn
                    ? `Total ${packages.length} active packages shown on the public website.`
                    : `Total ${packages.length} paket aktif tampil di halaman utama.`}
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreatePkg(true)}
                  className={`min-h-[44px] rounded-xl px-5 text-xs font-semibold ${
                    isDark
                      ? "bg-[#c6a75e] text-[#1f2a44] hover:bg-[#d4b874]"
                      : "bg-[#1f2a44] text-[#faf7f2] hover:bg-[#2a3859]"
                  }`}
                >
                  + {isEn ? "Add New Package" : "Tambah Paket Baru"}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {packages.map((pkg) => {
                const isEditing = editingPkgId === pkg.id;
                return (
                  <div
                    key={pkg.id}
                    className="rounded-2xl border border-[#ded6ca] bg-white p-5"
                  >
                    {isEditing ? (
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#7a5329]">
                            Nama Paket
                          </label>
                          <input
                            type="text"
                            value={pkgDraft.name}
                            onChange={(e) =>
                              setPkgDraft({ ...pkgDraft, name: e.target.value })
                            }
                            className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-semibold text-[#7a5329]">
                              Harga Dasar (Angka Rp)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={5000}
                              value={pkgDraft.base_price}
                              onChange={(e) =>
                                setPkgDraft({
                                  ...pkgDraft,
                                  base_price: Number(e.target.value) || 0,
                                })
                              }
                              className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#7a5329]">
                              Label Harga Tampil
                            </label>
                            <input
                              type="text"
                              value={pkgDraft.price_label}
                              onChange={(e) =>
                                setPkgDraft({
                                  ...pkgDraft,
                                  price_label: e.target.value,
                                })
                              }
                              className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#7a5329]">
                            Ringkasan
                          </label>
                          <textarea
                            rows={3}
                            value={pkgDraft.summary}
                            onChange={(e) =>
                              setPkgDraft({ ...pkgDraft, summary: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-[#cfc6b8] p-3 text-sm"
                          />
                        </div>
                        <div className="flex gap-2 pt-2">
                          <button
                            type="button"
                            disabled={actionBusyId === pkg.id}
                            onClick={() => handleSavePackage(pkg.id)}
                            className="min-h-[44px] rounded-lg bg-[#181614] px-4 text-xs font-semibold text-[#f7f3ec]"
                          >
                            Simpan Perubahan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPkgId(null)}
                            className="min-h-[44px] rounded-lg border border-[#cfc6b8] px-4 text-xs font-semibold text-[#181614]"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex h-full flex-col justify-between">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7a5329]">
                            {pkg.tier_code} · {pkg.duration_label}
                          </p>
                          <h3 className="mt-1 font-sans tracking-tight tabular-nums text-2xl font-semibold text-[#181614]">
                            {pkg.name}
                          </h3>
                          <p className="mt-1 text-base font-semibold text-[#7a5329]">
                            {pkg.price_label}{" "}
                            <span className="text-xs font-normal text-[#524c44]">
                              (Dasar: {formatRupiah(pkg.base_price)})
                            </span>
                          </p>
                          <p className="mt-2 text-xs leading-relaxed text-[#524c44]">
                            {pkg.summary}
                          </p>
                        </div>
                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#ede6dc] pt-3">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPkgId(pkg.id);
                              setPkgDraft({
                                name: pkg.name,
                                price_label: pkg.price_label,
                                base_price: pkg.base_price,
                                summary: pkg.summary,
                              });
                            }}
                            className="min-h-[44px] rounded-lg border border-[#181614] px-4 text-xs font-semibold text-[#181614] hover:bg-[#181614] hover:text-[#f7f3ec]"
                          >
                            {isEn ? "Edit Package" : "Edit Paket & Harga"}
                          </button>
                          <button
                            type="button"
                            disabled={actionBusyId === pkg.id}
                            onClick={() => handleDeletePackage(pkg.id, pkg.name)}
                            className="min-h-[44px] rounded-lg border border-[#b91c1c] px-4 text-xs font-semibold text-[#b91c1c] hover:bg-[#fee2e2] disabled:opacity-50"
                          >
                            {isEn ? "Delete" : "Hapus"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              </div>
            </section>
          )}

          {/* SECTION 6: PORTFOLIO GALLERY (FULL CRUD) */}
          {activeSection === "portfolio" && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#524c44]">
                  {isEn
                    ? `Total ${portfolio.length} portfolio photos published.`
                    : `Total ${portfolio.length} foto portofolio terpublikasi.`}
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreatePortfolio(true)}
                  className={`min-h-[44px] rounded-xl px-5 text-xs font-semibold ${
                    isDark
                      ? "bg-[#c6a75e] text-[#1f2a44] hover:bg-[#d4b874]"
                      : "bg-[#1f2a44] text-[#faf7f2] hover:bg-[#2a3859]"
                  }`}
                >
                  + {isEn ? "Add Portfolio Photo" : "Tambah Foto Portofolio"}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {portfolio.map((item) => {
                const isEditing = editingPortfolioId === item.id;
                return (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-[#ded6ca] bg-white"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#181614]">
                      <img
                        src={resolveImageSrc(item.image_path)}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-4">
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <input
                            type="text"
                            value={portfolioDraft.title}
                            onChange={(e) =>
                              setPortfolioDraft({
                                ...portfolioDraft,
                                title: e.target.value,
                              })
                            }
                            placeholder="Judul Foto"
                            className="min-h-[40px] w-full rounded-lg border border-[#cfc6b8] px-3 text-xs"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={portfolioDraft.category}
                              onChange={(e) =>
                                setPortfolioDraft({
                                  ...portfolioDraft,
                                  category: e.target.value,
                                })
                              }
                              className="min-h-[40px] rounded-lg border border-[#cfc6b8] px-2 text-xs"
                            >
                              {["heritage", "indoor", "campus", "solo", "couple", "group"].map(
                                (c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                )
                              )}
                            </select>
                            <select
                              value={portfolioDraft.city}
                              onChange={(e) =>
                                setPortfolioDraft({
                                  ...portfolioDraft,
                                  city: e.target.value,
                                })
                              }
                              className="min-h-[40px] rounded-lg border border-[#cfc6b8] px-2 text-xs"
                            >
                              {["Yogyakarta", "Solo", "Semarang"].map((city) => (
                                <option key={city} value={city}>
                                  {city}
                                </option>
                              ))}
                            </select>
                          </div>
                          <input
                            type="text"
                            value={portfolioDraft.campus}
                            onChange={(e) =>
                              setPortfolioDraft({
                                ...portfolioDraft,
                                campus: e.target.value,
                              })
                            }
                            placeholder="Kampus"
                            className="min-h-[40px] w-full rounded-lg border border-[#cfc6b8] px-3 text-xs"
                          />
                          <input
                            type="text"
                            value={portfolioDraft.venue}
                            onChange={(e) =>
                              setPortfolioDraft({
                                ...portfolioDraft,
                                venue: e.target.value,
                              })
                            }
                            placeholder="Venue"
                            className="min-h-[40px] w-full rounded-lg border border-[#cfc6b8] px-3 text-xs"
                          />
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              disabled={actionBusyId === item.id}
                              onClick={() => handleSavePortfolio(item.id)}
                              className="min-h-[40px] rounded-lg bg-[#181614] px-3.5 text-xs font-semibold text-[#f7f3ec]"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPortfolioId(null)}
                              className="min-h-[40px] rounded-lg border border-[#cfc6b8] px-3.5 text-xs font-semibold"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7a5329]">
                            {item.city} · {item.category}
                          </p>
                          <h3 className="mt-1 font-sans tracking-tight tabular-nums text-xl font-semibold text-[#181614]">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-xs text-[#524c44]">
                            {item.campus} · {item.venue}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPortfolioId(item.id);
                                setPortfolioDraft({
                                  title: item.title,
                                  category: item.category,
                                  campus: item.campus,
                                  venue: item.venue,
                                  city: item.city,
                                });
                              }}
                              className="min-h-[40px] rounded-lg border border-[#181614] px-3.5 text-xs font-semibold text-[#181614] hover:bg-[#181614] hover:text-[#f7f3ec]"
                            >
                              {isEn ? "Edit Info" : "Edit Info Foto"}
                            </button>
                            <button
                              type="button"
                              disabled={actionBusyId === item.id}
                              onClick={() => handleDeletePortfolio(item.id, item.title)}
                              className="min-h-[40px] rounded-lg border border-[#b91c1c] px-3.5 text-xs font-semibold text-[#b91c1c] hover:bg-[#fee2e2] disabled:opacity-50"
                            >
                              {isEn ? "Delete" : "Hapus"}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
            </section>
          )}

        </main>
      </div>

      {/* Mobile App-Style Bottom Navigation Bar (APK-like, visible on < lg) */}
      <nav
        aria-label={isEn ? "Mobile bottom navigation" : "Navigasi bawah aplikasi"}
        className={`fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] lg:hidden ${
          isDark
            ? "border-[#2e3d5e] bg-[#172035] text-[#c8d1e0]"
            : "border-[#e8dcc8] bg-white text-[#4e5b73]"
        }`}
      >
        <div className="grid h-[68px] grid-cols-5">
          {[
            {
              key: "overview" as const,
              label: isEn ? "Home" : "Beranda",
              icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-5 w-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5z" />
                </svg>
              ),
            },
            {
              key: "bookings" as const,
              label: isEn ? "Bookings" : "Booking",
              badge: metrics?.pending_bookings || 0,
              icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-5 w-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9l2 2 4-4" />
                </svg>
              ),
            },
            {
              key: "schedule" as const,
              label: isEn ? "Schedule" : "Jadwal",
              icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-5 w-5">
                  <rect x="3" y="4" width="18" height="18" rx="2.5" />
                  <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
                </svg>
              ),
            },
            {
              key: "finance" as const,
              label: isEn ? "Finance" : "Keuangan",
              icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-5 w-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5v-9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 12h2.5" />
                </svg>
              ),
            },
          ].map((tab) => {
            const active = activeSection === tab.key && !mobileMoreOpen;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => selectSection(tab.key)}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? isDark
                      ? "text-[#c6a75e]"
                      : "text-[#1f2a44]"
                    : isDark
                      ? "text-[#9ba8c0]"
                      : "text-[#6d788e]"
                }`}
              >
                <span className="relative">
                  {tab.icon}
                  {typeof tab.badge === "number" && tab.badge > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#c6a75e] px-1 text-[10px] font-bold text-[#1f2a44]">
                      {tab.badge}
                    </span>
                  )}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}

          {/* 5th Tab: More / Menu Sheet */}
          <button
            type="button"
            onClick={() => setMobileMoreOpen((prev) => !prev)}
            aria-expanded={mobileMoreOpen}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              mobileMoreOpen || activeSection === "packages" || activeSection === "portfolio"
                ? isDark
                  ? "text-[#c6a75e]"
                  : "text-[#1f2a44]"
                : isDark
                  ? "text-[#9ba8c0]"
                  : "text-[#6d788e]"
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-5 w-5">
              <circle cx="5" cy="12" r="1.5" fill="currentColor" />
              <circle cx="12" cy="12" r="1.5" fill="currentColor" />
              <circle cx="19" cy="12" r="1.5" fill="currentColor" />
            </svg>
            <span>{isEn ? "More" : "Lainnya"}</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet for Katalog, Language, Website & Logout */}
      {mobileMoreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? "More admin options" : "Menu admin lainnya"}
          onClick={() => setMobileMoreOpen(false)}
          className="fixed inset-0 z-50 flex items-end bg-[#11100e]/60 lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full rounded-t-3xl border-t p-5 pb-8 ${
              isDark
                ? "border-[#38496e] bg-[#1f2a44] text-[#f6f1e7]"
                : "border-[#e8dcc8] bg-white text-[#1f2a44]"
            }`}
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#c6a75e]/50" />
            <div className="flex items-center justify-between pb-3">
              <div>
                <p className="text-base font-bold">{admin.name}</p>
                <p className="text-xs opacity-75">{admin.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="min-h-[40px] rounded-xl border border-[#cfc6b8] px-3 text-xs font-semibold"
              >
                {isEn ? "Close" : "Tutup"}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => selectSection("packages")}
                className={`min-h-[60px] rounded-2xl border px-3.5 py-2.5 text-left ${
                  activeSection === "packages"
                    ? "border-[#c6a75e] bg-[#f3ece0] text-[#1f2a44]"
                    : isDark
                      ? "border-[#38496e] bg-[#273554]"
                      : "border-[#e8dcc8] bg-[#faf7f2]"
                }`}
              >
                <span className="block text-sm font-bold">
                  {isEn ? "Packages & Pricing" : "Paket & Harga"}
                </span>
                <span className="mt-0.5 block text-[11px] opacity-75">
                  {isEn ? "Edit prices or add package" : "Ubah harga & tambah paket"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => selectSection("portfolio")}
                className={`min-h-[60px] rounded-2xl border px-3.5 py-2.5 text-left ${
                  activeSection === "portfolio"
                    ? "border-[#c6a75e] bg-[#f3ece0] text-[#1f2a44]"
                    : isDark
                      ? "border-[#38496e] bg-[#273554]"
                      : "border-[#e8dcc8] bg-[#faf7f2]"
                }`}
              >
                <span className="block text-sm font-bold">
                  {isEn ? "Portfolio Gallery" : "Portofolio Galeri"}
                </span>
                <span className="mt-0.5 block text-[11px] opacity-75">
                  {isEn ? "Upload or delete photos" : "Tambah atau hapus foto"}
                </span>
              </button>
            </div>

            {/* Language & Theme quick row */}
            <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#e8dcc8] px-4 py-3">
              <span className="text-xs font-semibold">
                {isEn ? "Language" : "Bahasa"}
              </span>
              <div className="inline-flex rounded-xl border border-[#e8dcc8] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  aria-pressed={!isEn}
                  onClick={() => setLang("id")}
                  className={`min-h-[34px] rounded-lg px-3 ${
                    !isEn ? "bg-[#1f2a44] text-[#faf7f2]" : ""
                  }`}
                >
                  ID
                </button>
                <button
                  type="button"
                  aria-pressed={isEn}
                  onClick={() => setLang("en")}
                  className={`min-h-[34px] rounded-lg px-3 ${
                    isEn ? "bg-[#1f2a44] text-[#faf7f2]" : ""
                  }`}
                >
                  EN
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileMoreOpen(false);
                setChangePwdError("");
                setShowChangePasswordModal(true);
              }}
              className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#cfc6b8] text-xs font-semibold"
            >
              {isEn ? "Change Admin Password" : "Ganti Password Admin"}
            </button>

            <button
              type="button"
              onClick={handleInstallApp}
              className={`mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border text-xs font-semibold ${
                canInstallApp
                  ? "border-[#c6a75e] bg-[#c6a75e] text-[#1f2a44]"
                  : "border-[#c6a75e] text-[#8f7435]"
              }`}
            >
              <span>
                {isEn
                  ? "Install Admin App to Home Screen"
                  : "Pasang Aplikasi Admin ke Layar Utama (APK)"}
              </span>
            </button>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <Link
                href="/"
                className="flex min-h-[42px] items-center justify-center rounded-xl border border-[#cfc6b8] text-xs font-semibold"
              >
                {isEn ? "Public Website" : "Website Publik"}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className={`flex min-h-[42px] items-center justify-center rounded-xl text-xs font-semibold ${
                  isDark
                    ? "bg-[#c6a75e] text-[#1f2a44]"
                    : "bg-[#1f2a44] text-[#faf7f2]"
                }`}
              >
                {isEn ? "Sign Out" : "Keluar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Booking Modal */}
      {editBookingModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100e]/75 p-4"
          onClick={() => setEditBookingModal(null)}
        >
          <form
            onSubmit={handleSaveBookingEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#ded6ca] bg-white p-6 text-[#181614] shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#ede6dc] pb-3">
              <div>
                <p className="font-mono text-xs font-semibold text-[#7a5329]">
                  {editBookingModal.reference_code}
                </p>
                <h2 className="font-sans tracking-tight text-xl font-bold text-[#181614]">
                  {isEn ? "Edit Booking Details" : "Edit Detail Reservasi"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditBookingModal(null)}
                className="min-h-[40px] rounded-lg border border-[#cfc6b8] px-3 text-xs font-semibold"
              >
                {isEn ? "Close" : "Tutup"}
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Client Name *" : "Nama Klien *"}
                </label>
                <input
                  type="text"
                  required
                  value={editBookingDraft.full_name}
                  onChange={(e) => setEditBookingDraft({ ...editBookingDraft, full_name: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">WhatsApp *</label>
                <input
                  type="tel"
                  required
                  value={editBookingDraft.whatsapp}
                  onChange={(e) => setEditBookingDraft({ ...editBookingDraft, whatsapp: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "City" : "Kota"}
                </label>
                <select
                  value={editBookingDraft.city}
                  onChange={(e) => setEditBookingDraft({ ...editBookingDraft, city: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] bg-white px-3 text-sm"
                >
                  <option value="Yogyakarta">Yogyakarta</option>
                  <option value="Solo">Solo</option>
                  <option value="Semarang">Semarang</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Campus / Venue *" : "Kampus / Venue *"}
                </label>
                <input
                  type="text"
                  required
                  value={editBookingDraft.campus}
                  onChange={(e) => setEditBookingDraft({ ...editBookingDraft, campus: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Notes" : "Catatan"}
                </label>
                <textarea
                  rows={2}
                  value={editBookingDraft.notes}
                  onChange={(e) => setEditBookingDraft({ ...editBookingDraft, notes: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#cfc6b8] p-3 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t border-[#ede6dc] pt-4">
              <button
                type="button"
                onClick={() => setEditBookingModal(null)}
                className="min-h-[44px] rounded-lg border border-[#cfc6b8] px-4 text-xs font-semibold"
              >
                {isEn ? "Cancel" : "Batal"}
              </button>
              <button
                type="submit"
                disabled={actionBusyId === editBookingModal.id}
                className="min-h-[44px] rounded-lg bg-[#1f2a44] px-5 text-xs font-semibold text-[#faf7f2]"
              >
                {isEn ? "Save Changes" : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Package Modal */}
      {showCreatePkg && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100e]/75 p-4"
          onClick={() => setShowCreatePkg(false)}
        >
          <form
            onSubmit={handleCreatePackage}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#ded6ca] bg-white p-6 text-[#181614] shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#ede6dc] pb-3">
              <h2 className="font-sans text-xl font-bold text-[#181614]">
                {isEn ? "Add New Package" : "Tambah Paket Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreatePkg(false)}
                className="min-h-[40px] rounded-lg border border-[#cfc6b8] px-3 text-xs font-semibold"
              >
                {isEn ? "Close" : "Tutup"}
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Package Name *" : "Nama Paket *"}
                </label>
                <input
                  type="text"
                  required
                  value={newPkgDraft.name}
                  onChange={(e) => setNewPkgDraft({ ...newPkgDraft, name: e.target.value })}
                  placeholder="Misal: Exclusive Studio Session"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Participant Label *" : "Label Peserta *"}
                </label>
                <input
                  type="text"
                  required
                  value={newPkgDraft.tier_code}
                  onChange={(e) => setNewPkgDraft({ ...newPkgDraft, tier_code: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Duration *" : "Durasi *"}
                </label>
                <input
                  type="text"
                  required
                  value={newPkgDraft.duration_label}
                  onChange={(e) => setNewPkgDraft({ ...newPkgDraft, duration_label: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Base Price (Rp) *" : "Harga Dasar (Rp) *"}
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step={5000}
                  value={newPkgDraft.base_price}
                  onChange={(e) =>
                    setNewPkgDraft({
                      ...newPkgDraft,
                      base_price: Number(e.target.value) || 0,
                      price_label: `Start from Rp ${new Intl.NumberFormat("id-ID").format(Number(e.target.value) || 0)}`,
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Display Price Label *" : "Label Harga Tampil *"}
                </label>
                <input
                  type="text"
                  required
                  value={newPkgDraft.price_label}
                  onChange={(e) => setNewPkgDraft({ ...newPkgDraft, price_label: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Summary *" : "Ringkasan *"}
                </label>
                <textarea
                  rows={2}
                  required
                  value={newPkgDraft.summary}
                  onChange={(e) => setNewPkgDraft({ ...newPkgDraft, summary: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#cfc6b8] p-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Deliverables (1 per line)" : "Fasilitas Paket (1 per baris)"}
                </label>
                <textarea
                  rows={3}
                  value={newPkgDraft.deliverablesText}
                  onChange={(e) => setNewPkgDraft({ ...newPkgDraft, deliverablesText: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#cfc6b8] p-3 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t border-[#ede6dc] pt-4">
              <button
                type="button"
                onClick={() => setShowCreatePkg(false)}
                className="min-h-[44px] rounded-lg border border-[#cfc6b8] px-4 text-xs font-semibold"
              >
                {isEn ? "Cancel" : "Batal"}
              </button>
              <button
                type="submit"
                disabled={actionBusyId === -1}
                className="min-h-[44px] rounded-lg bg-[#1f2a44] px-5 text-xs font-semibold text-[#faf7f2]"
              >
                {isEn ? "Save Package" : "Simpan Paket"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Portfolio Modal (with image upload) */}
      {showCreatePortfolio && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100e]/75 p-4"
          onClick={() => setShowCreatePortfolio(false)}
        >
          <form
            onSubmit={handleCreatePortfolio}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#ded6ca] bg-white p-6 text-[#181614] shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#ede6dc] pb-3">
              <h2 className="font-sans text-xl font-bold text-[#181614]">
                {isEn ? "Add Portfolio Photo" : "Tambah Foto Portofolio"}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreatePortfolio(false)}
                className="min-h-[40px] rounded-lg border border-[#cfc6b8] px-3 text-xs font-semibold"
              >
                {isEn ? "Close" : "Tutup"}
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Upload Photo (JPG/PNG/WEBP, max 4MB)" : "Upload File Foto (JPG/PNG/WEBP, maks 4MB)"}
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setNewPortfolioFile(e.target.files?.[0] || null)}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] p-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Photo Title *" : "Judul Foto *"}
                </label>
                <input
                  type="text"
                  required
                  value={newPortfolioDraft.title}
                  onChange={(e) => setNewPortfolioDraft({ ...newPortfolioDraft, title: e.target.value })}
                  placeholder="Misal: Wisuda Heritage Kotagede"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Category" : "Kategori"}
                </label>
                <select
                  value={newPortfolioDraft.category}
                  onChange={(e) => setNewPortfolioDraft({ ...newPortfolioDraft, category: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] bg-white px-3 text-sm"
                >
                  {["solo", "couple", "group", "heritage", "indoor", "campus"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "City" : "Kota"}
                </label>
                <select
                  value={newPortfolioDraft.city}
                  onChange={(e) => setNewPortfolioDraft({ ...newPortfolioDraft, city: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] bg-white px-3 text-sm"
                >
                  <option value="Yogyakarta">Yogyakarta</option>
                  <option value="Solo">Solo</option>
                  <option value="Semarang">Semarang</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Campus *" : "Kampus *"}
                </label>
                <input
                  type="text"
                  required
                  value={newPortfolioDraft.campus}
                  onChange={(e) => setNewPortfolioDraft({ ...newPortfolioDraft, campus: e.target.value })}
                  placeholder="Misal: UGM"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Venue *" : "Lokasi / Venue *"}
                </label>
                <input
                  type="text"
                  required
                  value={newPortfolioDraft.venue}
                  onChange={(e) => setNewPortfolioDraft({ ...newPortfolioDraft, venue: e.target.value })}
                  placeholder="Misal: Taman Sari"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2 border-t border-[#ede6dc] pt-4">
              <button
                type="button"
                onClick={() => setShowCreatePortfolio(false)}
                className="min-h-[44px] rounded-lg border border-[#cfc6b8] px-4 text-xs font-semibold"
              >
                {isEn ? "Cancel" : "Batal"}
              </button>
              <button
                type="submit"
                disabled={actionBusyId === -2}
                className="min-h-[44px] rounded-lg bg-[#1f2a44] px-5 text-xs font-semibold text-[#faf7f2]"
              >
                {isEn ? "Save Photo" : "Simpan Foto"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manual Finance Entry Modal (Income / Expense) */}
      {financeEntryModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100e]/75 p-4"
          onClick={() => setFinanceEntryModal(null)}
        >
          <form
            onSubmit={handleSaveFinanceEntry}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#ded6ca] bg-white p-6 text-[#181614] shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#ede6dc] pb-3">
              <h2 className="font-sans text-xl font-bold text-[#181614]">
                {financeEntryModal.mode === "edit"
                  ? isEn ? "Edit Cash Transaction" : "Edit Transaksi Kas"
                  : financeEntryDraft.type === "income"
                    ? isEn ? "Record Manual Income" : "Catat Pemasukan Manual"
                    : isEn ? "Record Expense" : "Catat Pengeluaran Operasional"}
              </h2>
              <button
                type="button"
                onClick={() => setFinanceEntryModal(null)}
                className="min-h-[40px] rounded-lg border border-[#cfc6b8] px-3 text-xs font-semibold"
              >
                {isEn ? "Close" : "Tutup"}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Type *" : "Jenis Transaksi *"}
                </label>
                <select
                  value={financeEntryDraft.type}
                  onChange={(e) =>
                    setFinanceEntryDraft({
                      ...financeEntryDraft,
                      type: e.target.value as "income" | "expense",
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] bg-white px-3 text-sm"
                >
                  <option value="income">{isEn ? "Income" : "Pemasukan"}</option>
                  <option value="expense">{isEn ? "Expense" : "Pengeluaran"}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Date *" : "Tanggal *"}
                </label>
                <input
                  type="date"
                  required
                  value={financeEntryDraft.entry_date}
                  onChange={(e) =>
                    setFinanceEntryDraft({ ...financeEntryDraft, entry_date: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Category *" : "Kategori *"}
                </label>
                <select
                  value={financeEntryDraft.category}
                  onChange={(e) =>
                    setFinanceEntryDraft({ ...financeEntryDraft, category: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] bg-white px-3 text-sm"
                >
                  <option value="Transport & Bensin">Transport &amp; Bensin</option>
                  <option value="Sewa Venue / Parkir">Sewa Venue / Parkir</option>
                  <option value="Fee Fotografer / Editor">Fee Fotografer / Editor</option>
                  <option value="Peralatan & Properti">Peralatan &amp; Properti</option>
                  <option value="Cetak Foto / Album">Cetak Foto / Album</option>
                  <option value="Add-on / Tip Tunai">Add-on / Tip Tunai</option>
                  <option value="Pemasukan Lainnya">Pemasukan Lainnya</option>
                  <option value="Pengeluaran Lainnya">Pengeluaran Lainnya</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Payment Method" : "Metode"}
                </label>
                <select
                  value={financeEntryDraft.payment_method}
                  onChange={(e) =>
                    setFinanceEntryDraft({ ...financeEntryDraft, payment_method: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] bg-white px-3 text-sm"
                >
                  <option value="Cash">Cash</option>
                  <option value="Transfer BCA">Transfer BCA</option>
                  <option value="Transfer Mandiri">Transfer Mandiri</option>
                  <option value="QRIS">QRIS</option>
                  <option value="E-Wallet">E-Wallet</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Description *" : "Keterangan Singkat *"}
                </label>
                <input
                  type="text"
                  required
                  value={financeEntryDraft.title}
                  onChange={(e) =>
                    setFinanceEntryDraft({ ...financeEntryDraft, title: e.target.value })
                  }
                  placeholder="Misal: Bensin sesi UGM / Cetak album tambahan"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Amount (Rp) *" : "Nominal (Rp) *"}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  step={1}
                  value={financeEntryDraft.amount}
                  onChange={(e) =>
                    setFinanceEntryDraft({
                      ...financeEntryDraft,
                      amount: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Notes (Optional)" : "Catatan (Opsional)"}
                </label>
                <input
                  type="text"
                  value={financeEntryDraft.notes}
                  onChange={(e) =>
                    setFinanceEntryDraft({ ...financeEntryDraft, notes: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-[#ede6dc] pt-4">
              <button
                type="button"
                onClick={() => setFinanceEntryModal(null)}
                className="min-h-[44px] rounded-lg border border-[#cfc6b8] px-4 text-xs font-semibold"
              >
                {isEn ? "Cancel" : "Batal"}
              </button>
              <button
                type="submit"
                disabled={actionBusyId === -3}
                className="min-h-[44px] rounded-lg bg-[#1f2a44] px-5 text-xs font-semibold text-[#faf7f2]"
              >
                {isEn ? "Save Transaction" : "Simpan Transaksi"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Offline Booking Modal */}
      {offlineSlotTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="offline-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100e]/75 p-4"
          onClick={() => setOfflineSlotTarget(null)}
        >
          <form
            onSubmit={handleCreateOfflineBooking}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#ded6ca] bg-white p-6 text-[#181614] shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#ede6dc] pb-3">
              <div>
                <p className="font-mono text-xs font-semibold text-[#7a5329]">
                  {offlineSlotTarget.date} · Slot {offlineSlotTarget.slot.toUpperCase()}
                </p>
                <h2
                  id="offline-modal-title"
                  className="font-sans tracking-tight tabular-nums text-2xl font-semibold text-[#181614]"
                >
                  Catat Booking Offline
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOfflineSlotTarget(null)}
                className="min-h-[40px] min-w-[40px] rounded-lg border border-[#cfc6b8] px-2.5 text-xs font-semibold"
              >
                Tutup
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Nama Klien *
                </label>
                <input
                  type="text"
                  required
                  value={offlineDraft.full_name}
                  onChange={(e) =>
                    setOfflineDraft({ ...offlineDraft, full_name: e.target.value })
                  }
                  placeholder="Nama lengkap customer"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  value={offlineDraft.whatsapp}
                  onChange={(e) =>
                    setOfflineDraft({ ...offlineDraft, whatsapp: e.target.value })
                  }
                  placeholder="08xxxxxxxxxx"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Kota
                </label>
                <select
                  value={offlineDraft.city}
                  onChange={(e) =>
                    setOfflineDraft({ ...offlineDraft, city: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] bg-white px-3 text-sm"
                >
                  <option value="Yogyakarta">Yogyakarta</option>
                  <option value="Solo">Solo</option>
                  <option value="Semarang">Semarang</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Kampus / Venue
                </label>
                <input
                  type="text"
                  value={offlineDraft.campus}
                  onChange={(e) =>
                    setOfflineDraft({ ...offlineDraft, campus: e.target.value })
                  }
                  placeholder="Misal: UGM / Rumah Pesik"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Paket Dipilih
                </label>
                <select
                  value={offlineDraft.package_slug}
                  onChange={(e) =>
                    setOfflineDraft({ ...offlineDraft, package_slug: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] bg-white px-3 text-sm"
                >
                  {packages.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.name} ({formatRupiah(p.base_price)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Uang Masuk / DP (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={offlineDraft.amount_paid}
                  onChange={(e) =>
                    setOfflineDraft({
                      ...offlineDraft,
                      amount_paid: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Metode Bayar
                </label>
                <select
                  value={offlineDraft.payment_method}
                  onChange={(e) =>
                    setOfflineDraft({ ...offlineDraft, payment_method: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] bg-white px-3 text-sm"
                >
                  <option value="Cash">Cash</option>
                  <option value="Transfer BCA">Transfer BCA</option>
                  <option value="Transfer Mandiri">Transfer Mandiri</option>
                  <option value="QRIS">QRIS</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={offlineDraft.notes}
                  onChange={(e) =>
                    setOfflineDraft({ ...offlineDraft, notes: e.target.value })
                  }
                  placeholder="Booking via WhatsApp / datang langsung..."
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-[#ede6dc] pt-4">
              <button
                type="button"
                onClick={() => setOfflineSlotTarget(null)}
                className="min-h-[44px] rounded-lg border border-[#cfc6b8] px-4 text-xs font-semibold text-[#181614]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={offlineSubmitting}
                className="min-h-[44px] rounded-lg bg-[#181614] px-5 text-xs font-semibold text-[#d4ae82] hover:bg-[#2a2621] disabled:opacity-60"
              >
                {offlineSubmitting ? "Menyimpan..." : "Simpan & Kunci Slot"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Payment Recording Modal */}
      {paymentModalBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100e]/75 p-4"
          onClick={() => setPaymentModalBooking(null)}
        >
          <form
            onSubmit={handleSavePayment}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#ded6ca] bg-white p-6 text-[#181614] shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#ede6dc] pb-3">
              <div>
                <p className="font-mono text-xs font-semibold text-[#7a5329]">
                  {paymentModalBooking.reference_code}
                </p>
                <h2
                  id="payment-modal-title"
                  className="font-sans tracking-tight tabular-nums text-2xl font-semibold text-[#181614]"
                >
                  Catat Pembayaran: {paymentModalBooking.full_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalBooking(null)}
                className="min-h-[40px] min-w-[40px] rounded-lg border border-[#cfc6b8] px-2.5 text-xs font-semibold"
              >
                Tutup
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Harga Paket (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={paymentDraft.package_price}
                  onChange={(e) =>
                    setPaymentDraft({
                      ...paymentDraft,
                      package_price: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Add-on (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={paymentDraft.addon_amount}
                  onChange={(e) =>
                    setPaymentDraft({
                      ...paymentDraft,
                      addon_amount: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Diskon (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={paymentDraft.discount_amount}
                  onChange={(e) =>
                    setPaymentDraft({
                      ...paymentDraft,
                      discount_amount: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-[#faf7f2] px-4 py-3 text-xs">
              <div className="flex justify-between font-semibold text-[#181614]">
                <span>Total Tagihan Bersih:</span>
                <span>{formatRupiah(draftTotalBill)}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPaymentDraft({
                      ...paymentDraft,
                      amount_paid: Math.round(draftTotalBill * 0.5),
                      payment_status: "dp_paid",
                    })
                  }
                  className="rounded-lg border border-[#b45309] bg-[#fef3c7] px-2.5 py-1 text-[11px] font-semibold text-[#78350f]"
                >
                  Isi DP 50% ({formatRupiah(Math.round(draftTotalBill * 0.5))})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPaymentDraft({
                      ...paymentDraft,
                      amount_paid: draftTotalBill,
                      payment_status: "paid",
                    })
                  }
                  className="rounded-lg border border-[#15803d] bg-[#dcfce7] px-2.5 py-1 text-[11px] font-semibold text-[#14532d]"
                >
                  Isi Lunas 100% ({formatRupiah(draftTotalBill)})
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Uang Masuk (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={paymentDraft.amount_paid}
                  onChange={(e) =>
                    setPaymentDraft({
                      ...paymentDraft,
                      amount_paid: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Status Bayar
                </label>
                <select
                  value={paymentDraft.payment_status}
                  onChange={(e) =>
                    setPaymentDraft({
                      ...paymentDraft,
                      payment_status: e.target.value as AdminBooking["payment_status"],
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] bg-white px-3 text-sm"
                >
                  <option value="unpaid">Belum Bayar</option>
                  <option value="dp_paid">DP Masuk</option>
                  <option value="paid">Lunas</option>
                  <option value="refunded">Refund</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  Metode Bayar
                </label>
                <select
                  value={paymentDraft.payment_method}
                  onChange={(e) =>
                    setPaymentDraft({
                      ...paymentDraft,
                      payment_method: e.target.value,
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#cfc6b8] bg-white px-3 text-sm"
                >
                  <option value="Transfer BCA">Transfer BCA</option>
                  <option value="Transfer Mandiri">Transfer Mandiri</option>
                  <option value="Transfer BNI / BRI">Transfer BNI / BRI</option>
                  <option value="QRIS">QRIS</option>
                  <option value="E-Wallet (GoPay/OVO/DANA)">E-Wallet</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-[#ede6dc] pt-4">
              <button
                type="button"
                onClick={() => setPaymentModalBooking(null)}
                className="min-h-[44px] rounded-lg border border-[#cfc6b8] px-4 text-xs font-semibold text-[#181614]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={actionBusyId === paymentModalBooking.id}
                className="min-h-[44px] rounded-lg bg-[#181614] px-5 text-xs font-semibold text-[#d4ae82] hover:bg-[#2a2621] disabled:opacity-60"
              >
                Simpan Pembayaran
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Change Password Modal (Authenticated Admin) */}
      {showChangePasswordModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="change-pwd-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100e]/75 p-4"
          onClick={() => setShowChangePasswordModal(false)}
        >
          <form
            onSubmit={handleChangePassword}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#ded6ca] bg-white p-6 text-[#181614] shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#ede6dc] pb-3">
              <h2 id="change-pwd-title" className="font-sans text-lg font-bold text-[#181614]">
                {isEn ? "Change Admin Password" : "Ganti Password Admin"}
              </h2>
              <button
                type="button"
                onClick={() => setShowChangePasswordModal(false)}
                className="min-h-[38px] rounded-lg border border-[#cfc6b8] px-3 text-xs font-semibold"
              >
                {isEn ? "Close" : "Tutup"}
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Current Password *" : "Password Lama *"}
                </label>
                <input
                  type="password"
                  required
                  value={changePwdDraft.current_password}
                  onChange={(e) =>
                    setChangePwdDraft({ ...changePwdDraft, current_password: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#cfc6b8] px-3 text-base"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "New Password (min 8 chars) *" : "Password Baru (min. 8 huruf/angka) *"}
                </label>
                <input
                  type="password"
                  minLength={8}
                  required
                  value={changePwdDraft.new_password}
                  onChange={(e) =>
                    setChangePwdDraft({ ...changePwdDraft, new_password: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#cfc6b8] px-3 text-base"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7a5329]">
                  {isEn ? "Repeat New Password *" : "Ulangi Password Baru *"}
                </label>
                <input
                  type="password"
                  minLength={8}
                  required
                  value={changePwdDraft.new_password_confirmation}
                  onChange={(e) =>
                    setChangePwdDraft({
                      ...changePwdDraft,
                      new_password_confirmation: e.target.value,
                    })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#cfc6b8] px-3 text-base"
                />
              </div>

              {changePwdError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#dc2626] bg-[#fee2e2] px-3 py-2 text-xs text-[#7f1d1d]"
                >
                  {changePwdError}
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-[#ede6dc] pt-4">
              <button
                type="button"
                onClick={() => setShowChangePasswordModal(false)}
                className="min-h-[42px] rounded-xl border border-[#cfc6b8] px-4 text-xs font-semibold"
              >
                {isEn ? "Cancel" : "Batal"}
              </button>
              <button
                type="submit"
                disabled={changePwdSubmitting}
                className="min-h-[42px] rounded-xl bg-[#1f2a44] px-5 text-xs font-semibold text-[#faf7f2] disabled:opacity-60"
              >
                {changePwdSubmitting
                  ? isEn ? "Saving..." : "Menyimpan..."
                  : isEn ? "Save Password" : "Simpan Password"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
