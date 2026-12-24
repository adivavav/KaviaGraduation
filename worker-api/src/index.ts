import { Hono } from "hono";
import { cors } from "hono/cors";

export interface Env {
  DB: D1Database;
  APP_ENV?: string;
  ALLOWED_ORIGINS?: string;
  ADMIN_DEFAULT_PASSWORD?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
}

type AdminUserRow = {
  id: number;
  name: string;
  email: string;
  password_hash: string;
};

type AdminTokenRow = {
  id: number;
  user_id: number;
  token_hash: string;
  expires_at: string;
};

type Variables = {
  adminUser: AdminUserRow;
  adminToken: AdminTokenRow;
};

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

const SLOT_DEFS = [
  { code: "pagi", label: "Pagi (07:00 - 10:00)" },
  { code: "siang", label: "Siang (11:00 - 14:00)" },
  { code: "sore", label: "Sore (15:00 - 18:00)" },
] as const;

const SLOT_LABEL_MAP: Record<string, string> = {
  pagi: "Pagi (07:00 - 10:00)",
  siang: "Siang (11:00 - 14:00)",
  sore: "Sore (15:00 - 18:00)",
};

const VERIFIED_BRAND = {
  name: "Kavia Graduation",
  wordmark: "Kavia Grads.",
  tagline: "Where Moments Become Memories",
  pillars: ["Timeless", "Elegant", "Meaningful"],
  cities: ["Yogyakarta (YK)", "Solo (SOC)", "Semarang (SMG)"],
  instagram: "https://www.instagram.com/kaviagraduation/",
  instagram_handle: "@kaviagraduation",
  tiktok: "https://www.tiktok.com/@kavia.graduation",
  tiktok_handle: "@kavia.graduation",
};

const OFFICIAL_ADDONS = [
  {
    id: "extra-person",
    name: "Tambah Orang",
    price_label: "+ Rp 50.000 / orang",
    note: "Tambahan wisudawan atau anggota foto di luar kuota paket",
  },
  {
    id: "extra-time",
    name: "Extra Time 30 Menit",
    price_label: "+ Rp 150.000",
    note: "Perpanjangan durasi sesi foto di lokasi yang sama",
  },
  {
    id: "extra-edit",
    name: "Tambah File Edit",
    price_label: "+ Rp 20.000 / foto",
    note: "Tambahan foto retouch & color grading pilihan Anda",
  },
];

const BOOKING_PROCESS_STEPS = [
  {
    step: "01",
    title: "Pilih Paket & Tanggal",
    detail: "Pilih paket foto wisuda serta cek tanggal dan slot waktu yang masih kosong.",
  },
  {
    step: "02",
    title: "Isi Formulir Reservasi",
    detail: "Lengkapi data diri, kampus/venue, dan kirim permintaan reservasi untuk mengunci slot.",
  },
  {
    step: "03",
    title: "Konfirmasi & DP 50%",
    detail: "Admin menghubungi via WhatsApp; jadwal resmi dikunci setelah DP minimal 50%.",
  },
  {
    step: "04",
    title: "Hari Sesi Foto",
    detail: "Fotografer datang ke kampus atau venue pilihan dengan arahan pose sepanjang sesi.",
  },
  {
    step: "05",
    title: "Pengiriman File Drive",
    detail: "Seluruh file asli & file edit pilihan dikirim melalui Google Drive dalam 3-14 hari kerja.",
  },
];

const TERMS_SUMMARY = [
  "Booking sah setelah pembayaran DP minimal 50%; pelunasan maksimal pada hari sesi atau sebelum file dikirim.",
  "Reschedule maksimal H-3 dan berlaku 1 kali perubahan jadwal; pembatalan oleh klien membuat DP hangus.",
  "Semua file asli dan hasil edit dikirim melalui Google Drive dalam 3 sampai 14 hari kerja.",
];

// Security headers & strict CORS
app.use("*", async (c, next) => {
  const allowed = c.env.ALLOWED_ORIGINS || "";
  const allowedList = allowed
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const corsMiddleware = cors({
    origin: (origin) => {
      if (!origin) return "";
      if (allowed === "*") return origin;
      return allowedList.includes(origin) ? origin : "";
    },
    allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "Accept"],
    maxAge: 86400,
  });
  return corsMiddleware(c, next);
});

app.use("*", async (c, next) => {
  await next();
  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  c.header("Cache-Control", "no-store");
});

// D1-backed Rate Limiter (OWASP A07:2025 / ASVS 5.0 6.3.1)
function getClientIp(c: { req: { header: (name: string) => string | undefined } }): string {
  return (
    c.req.header("CF-Connecting-IP") ||
    c.req.header("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

async function checkRateLimit(
  db: D1Database,
  key: string,
  maxAttempts: number,
  windowSeconds: number
): Promise<{ allowed: boolean; retryAfter: number }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const existing = (await db
    .prepare("SELECT attempts, window_start FROM rate_limits WHERE key = ?")
    .bind(key)
    .first()) as { attempts: number; window_start: number } | null;

  if (!existing || nowSec - existing.window_start >= windowSeconds) {
    await db
      .prepare(
        "INSERT INTO rate_limits (key, attempts, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET attempts = 1, window_start = excluded.window_start"
      )
      .bind(key, nowSec)
      .run();
    return { allowed: true, retryAfter: 0 };
  }

  if (existing.attempts >= maxAttempts) {
    const retryAfter = Math.max(1, windowSeconds - (nowSec - existing.window_start));
    return { allowed: false, retryAfter };
  }

  await db
    .prepare("UPDATE rate_limits SET attempts = attempts + 1 WHERE key = ?")
    .bind(key)
    .run();

  return { allowed: true, retryAfter: 0 };
}

// Crypto helpers (Web Crypto API)
function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return toHex(hash);
}

async function hashPassword(password: string, existingSalt?: string): Promise<string> {
  const saltBytes = existingSalt
    ? new TextEncoder().encode(existingSalt)
    : crypto.getRandomValues(new Uint8Array(16));
  const saltHex = existingSalt || toHex(saltBytes);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new TextEncoder().encode(saltHex),
      iterations: 100000,
      hash: "SHA-256",
    },
    key,
    256
  );
  return `pbkdf2:${saltHex}:${toHex(derived)}`;
}

async function verifyPassword(
  password: string,
  storedHash: string,
  env: Env,
  userId?: number
): Promise<boolean> {
  const defaultPwd = env.ADMIN_DEFAULT_PASSWORD || "KaviaAdmin#2026";
  // First-time bootstrap upgrade from seed_pending placeholder
  if (storedHash === "pbkdf2:kavia2026salt:seed_pending") {
    if (constantTimeEqual(password, defaultPwd)) {
      if (userId) {
        const upgraded = await hashPassword(password);
        await env.DB.prepare("UPDATE admin_users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?")
          .bind(upgraded, userId)
          .run();
      }
      return true;
    }
    return false;
  }

  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "pbkdf2") return false;
  const [, saltHex] = parts;
  const candidate = await hashPassword(password, saltHex);
  return constantTimeEqual(candidate, storedHash);
}

function generateRandomHex(bytesLen = 32): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytesLen)));
}

function generateSixDigitCode(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(arr[0] % 1000000).padStart(6, "0");
}

function generateRefCode(prefix = "KV"): string {
  return `${prefix}-${generateRandomHex(5).toUpperCase()}`;
}

function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || `item-${Date.now()}`;
}

function makeActiveSlotKey(date: string, slot: string, status: string): string | null {
  if (status === "cancelled") return null;
  return `${date}|${slot}`;
}

function todayWibIso(): string {
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

function formatBookingRow(row: Record<string, unknown>) {
  const pkgPrice = Number(row.package_price || 0);
  const addon = Number(row.addon_amount || 0);
  const discount = Number(row.discount_amount || 0);
  const totalBill = Math.max(0, pkgPrice + addon - discount);
  const amountPaid = Number(row.amount_paid || 0);
  const remainingBalance = Math.max(0, totalBill - amountPaid);
  const timeSlot = String(row.time_slot || "pagi");

  return {
    id: Number(row.id),
    reference_code: String(row.reference_code),
    full_name: String(row.full_name),
    email: String(row.email),
    whatsapp: String(row.whatsapp),
    city: String(row.city),
    campus: String(row.campus),
    session_type: String(row.session_type),
    package_slug: String(row.package_slug),
    preferred_date: String(row.preferred_date),
    time_slot: timeSlot,
    time_slot_label: SLOT_LABEL_MAP[timeSlot] || timeSlot,
    notes: row.notes ? String(row.notes) : null,
    status: String(row.status),
    package_price: pkgPrice,
    addon_amount: addon,
    discount_amount: discount,
    total_bill: totalBill,
    amount_paid: amountPaid,
    remaining_balance: remainingBalance,
    payment_status: String(row.payment_status || "unpaid"),
    payment_method: row.payment_method ? String(row.payment_method) : null,
    paid_at: row.paid_at ? String(row.paid_at) : null,
    created_at: String(row.created_at || ""),
  };
}

function formatPackageRow(row: Record<string, unknown>) {
  let deliverables: string[] = [];
  try {
    deliverables = JSON.parse(String(row.deliverables || "[]"));
  } catch {
    deliverables = [];
  }
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    tier_code: String(row.tier_code),
    summary: String(row.summary),
    duration_label: String(row.duration_label),
    deliverables,
    price_label: String(row.price_label),
    base_price: Number(row.base_price || 0),
    city_coverage: String(row.city_coverage || "Yogyakarta · Solo · Semarang"),
    is_highlighted: Boolean(row.is_highlighted),
  };
}

function formatPortfolioRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    category: String(row.category),
    campus: String(row.campus),
    venue: String(row.venue),
    city: String(row.city),
    image_path: String(row.image_path),
    alt_text: String(row.alt_text),
    caption: row.caption ? String(row.caption) : null,
    featured: Boolean(row.featured),
  };
}

// Health check
app.get("/", (c) =>
  c.json({ service: "Kavia Graduation API (Cloudflare Worker + D1)", status: "ok" })
);

// Public Catalog
app.get("/api/v1/catalog", async (c) => {
  const category = (c.req.query("category") || "all").trim().toLowerCase();
  const validCategories = ["all", "heritage", "indoor", "campus", "solo", "couple", "group"];
  const safeCat = validCategories.includes(category) ? category : "all";

  const portfolioQuery =
    safeCat === "all"
      ? c.env.DB.prepare("SELECT * FROM portfolio_items ORDER BY sort_order ASC, id DESC").all()
      : c.env.DB.prepare(
          "SELECT * FROM portfolio_items WHERE category = ? ORDER BY sort_order ASC, id DESC"
        )
          .bind(safeCat)
          .all();

  const [portfolioRes, packagesRes] = await Promise.all([
    portfolioQuery,
    c.env.DB.prepare("SELECT * FROM packages ORDER BY sort_order ASC, id ASC").all(),
  ]);

  return c.json({
    brand: VERIFIED_BRAND,
    portfolio: (portfolioRes.results || []).map(formatPortfolioRow),
    packages: (packagesRes.results || []).map(formatPackageRow),
    addons: OFFICIAL_ADDONS,
    booking_process: BOOKING_PROCESS_STEPS,
    terms_summary: TERMS_SUMMARY,
  });
});

// Public Availability
app.get("/api/v1/availability", async (c) => {
  const today = todayWibIso();
  const rawMonth = c.req.query("month") || today.slice(0, 7);
  const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : today.slice(0, 7);
  const startDate = `${month}-01`;
  const endDate = `${month}-31`;

  const res = await c.env.DB.prepare(
    "SELECT preferred_date, time_slot FROM bookings WHERE status != 'cancelled' AND preferred_date >= ? AND preferred_date <= ?"
  )
    .bind(startDate, endDate)
    .all();

  const bookedByDate: Record<string, string[]> = {};
  for (const row of res.results || []) {
    const d = String(row.preferred_date);
    const s = String(row.time_slot);
    if (!bookedByDate[d]) bookedByDate[d] = [];
    if (!bookedByDate[d].includes(s)) bookedByDate[d].push(s);
  }

  const fullDates = Object.entries(bookedByDate)
    .filter(([, slots]) => slots.length >= SLOT_DEFS.length)
    .map(([d]) => d);

  return c.json({
    month,
    today,
    slots: SLOT_DEFS,
    booked_by_date: bookedByDate,
    full_dates: fullDates,
  });
});

// Public Create Booking (anti-double-booking via UNIQUE active_slot_key + rate limit)
app.post("/api/v1/bookings", async (c) => {
  const rl = await checkRateLimit(c.env.DB, `booking:${getClientIp(c)}`, 5, 600);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfter));
    return c.json(
      { message: "Terlalu banyak permintaan reservasi. Silakan coba lagi beberapa menit lagi." },
      429
    );
  }

  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return c.json({ message: "Format data reservasi tidak valid." }, 422);
  }

  const errors: Record<string, string[]> = {};
  const fullName = String(body.full_name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const whatsapp = String(body.whatsapp || "").trim();
  const city = String(body.city || "Yogyakarta").trim();
  const campus = String(body.campus || "").trim();
  const sessionType = String(body.session_type || "Personal Packages").trim();
  const packageSlug = String(body.package_slug || "personal-packages").trim();
  const preferredDate = String(body.preferred_date || "").trim();
  const timeSlot = String(body.time_slot || "").trim();
  const notes = body.notes ? String(body.notes).trim().slice(0, 600) : null;

  if (fullName.length < 2) errors.full_name = ["Nama lengkap wajib diisi."];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = ["Alamat email tidak valid."];
  if (!/^[0-9+\-\s()]{8,20}$/.test(whatsapp)) errors.whatsapp = ["Nomor WhatsApp wajib diisi dengan benar."];
  if (campus.length < 2) errors.campus = ["Nama kampus atau venue wajib diisi."];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) || preferredDate < todayWibIso()) {
    errors.preferred_date = ["Pilih tanggal wisuda yang valid (minimal hari ini)."];
  }
  if (!["pagi", "siang", "sore"].includes(timeSlot)) {
    errors.time_slot = ["Pilih slot waktu sesi (Pagi, Siang, atau Sore)."];
  }

  if (Object.keys(errors).length > 0) {
    return c.json(
      { message: "Periksa kembali kolom formulir yang ditandai di bawah.", errors },
      422
    );
  }

  const pkgRow = await c.env.DB.prepare("SELECT base_price, name FROM packages WHERE slug = ?")
    .bind(packageSlug)
    .first();
  const packagePrice = Number(pkgRow?.base_price || 275000);
  const resolvedSessionType = pkgRow?.name ? String(pkgRow.name) : sessionType;
  const activeSlotKey = makeActiveSlotKey(preferredDate, timeSlot, "pending");
  const refCode = generateRefCode("KV");

  try {
    const insertRes = await c.env.DB.prepare(
      `INSERT INTO bookings (
        reference_code, full_name, email, whatsapp, city, campus, session_type,
        package_slug, preferred_date, time_slot, active_slot_key, notes,
        status, package_price, addon_amount, discount_amount, amount_paid, payment_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, 0, 0, 0, 'unpaid')`
    )
      .bind(
        refCode,
        fullName,
        email,
        whatsapp,
        city,
        campus,
        resolvedSessionType,
        packageSlug,
        preferredDate,
        timeSlot,
        activeSlotKey,
        notes,
        packagePrice
      )
      .run();

    const created = await c.env.DB.prepare("SELECT * FROM bookings WHERE id = ?")
      .bind(insertRes.meta.last_row_id)
      .first();

    return c.json(
      {
        message: `Reservasi Anda untuk tanggal ${preferredDate} (${SLOT_LABEL_MAP[timeSlot]}) telah dicatat. Tim Kavia Graduation akan segera menghubungi via WhatsApp.`,
        reference_code: refCode,
        booking: created ? formatBookingRow(created) : null,
      },
      201
    );
  } catch (err) {
    const msg = String(err);
    if (msg.includes("UNIQUE") || msg.includes("active_slot_key")) {
      return c.json(
        {
          message: "Maaf, tanggal dan slot waktu tersebut baru saja dipesan klien lain. Silakan pilih slot atau tanggal lain.",
          errors: { time_slot: ["Slot waktu ini sudah terisi."] },
        },
        409
      );
    }
    return c.json({ message: "Terjadi kesalahan saat menyimpan reservasi." }, 500);
  }
});

// Admin Auth: Login (rate limited 5/min per IP+email)
app.post("/api/v1/admin/login", async (c) => {
  const body = await c.req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");

  const rl = await checkRateLimit(c.env.DB, `login:${getClientIp(c)}:${email}`, 5, 60);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfter));
    return c.json(
      { message: "Terlalu banyak percobaan login gagal. Coba lagi dalam 1 menit." },
      429
    );
  }

  if (!email || password.length < 8) {
    return c.json({ message: "Email dan kata sandi admin wajib diisi." }, 422);
  }

  const user = (await c.env.DB.prepare("SELECT * FROM admin_users WHERE email = ?")
    .bind(email)
    .first()) as AdminUserRow | null;

  if (!user || !(await verifyPassword(password, user.password_hash, c.env, user.id))) {
    return c.json({ message: "Email atau kata sandi admin tidak sesuai." }, 401);
  }

  await c.env.DB.prepare("DELETE FROM admin_tokens WHERE user_id = ? AND expires_at < datetime('now')")
    .bind(user.id)
    .run();

  const rawToken = generateRandomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();

  await c.env.DB.prepare(
    "INSERT INTO admin_tokens (user_id, token_hash, expires_at, last_used_at) VALUES (?, ?, ?, datetime('now'))"
  )
    .bind(user.id, tokenHash, expiresAt)
    .run();

  return c.json({
    token: rawToken,
    expires_at: expiresAt,
    admin: { name: user.name, email: user.email },
  });
});

// Admin Auth: Forgot Password (NEVER leaks reset code in production; rate limited 5/15m)
app.post("/api/v1/admin/forgot-password", async (c) => {
  const body = await c.req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ message: "Format email tidak valid." }, 422);
  }

  const rl = await checkRateLimit(c.env.DB, `forgot:${getClientIp(c)}:${email}`, 5, 900);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfter));
    return c.json(
      { message: "Terlalu banyak permintaan reset password. Tunggu beberapa menit sebelum mencoba lagi." },
      429
    );
  }

  const neutralMessage =
    "Jika email terdaftar sebagai admin, kode reset 6 digit telah dikirim ke email Anda dan berlaku 15 menit.";
  const user = (await c.env.DB.prepare("SELECT id, email FROM admin_users WHERE email = ?")
    .bind(email)
    .first()) as AdminUserRow | null;

  if (!user) {
    return c.json({ message: neutralMessage });
  }

  const code = generateSixDigitCode();
  const codeHash = await sha256Hex(code);
  const createdAt = new Date().toISOString();

  await c.env.DB.prepare(
    "INSERT INTO password_reset_tokens (email, token, created_at) VALUES (?, ?, ?) ON CONFLICT(email) DO UPDATE SET token = excluded.token, created_at = excluded.created_at"
  )
    .bind(email, codeHash, createdAt)
    .run();

  // Deliver OTP via Resend API when configured in Cloudflare Secrets (never returned in HTTP response in prod)
  if (c.env.RESEND_API_KEY) {
    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${c.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: c.env.RESEND_FROM_EMAIL || "Kavia Graduation <onboarding@resend.dev>",
          to: [email],
          subject: "Kode Reset Password Admin - Kavia Graduation",
          text: `Kode reset password admin Kavia Graduation Anda adalah: ${code}\n\nKode berlaku selama 15 menit. Abaikan email ini jika Anda tidak meminta reset password.`,
        }),
      });
    } catch {
      // Do not leak mail delivery internals to client
    }
  }

  const resp: Record<string, unknown> = {
    message: neutralMessage,
    expires_in_minutes: 15,
  };

  // STRICT: Only return dev_reset_code in local/testing environments, NEVER in production
  if (c.env.APP_ENV === "local" || c.env.APP_ENV === "testing") {
    resp.dev_reset_code = code;
  }

  return c.json(resp);
});

// Admin Auth: Reset Password (rate limited 5/15m per IP+email)
app.post("/api/v1/admin/reset-password", async (c) => {
  const body = await c.req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  const code = String(body?.code || "").trim();
  const password = String(body?.password || "");
  const confirmation = String(body?.password_confirmation || "");

  const rl = await checkRateLimit(c.env.DB, `reset:${getClientIp(c)}:${email}`, 5, 900);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfter));
    return c.json(
      { message: "Terlalu banyak percobaan kode reset. Silakan tunggu 15 menit." },
      429
    );
  }

  if (!/^\d{6}$/.test(code)) {
    return c.json({ message: "Kode verifikasi harus berupa 6 angka." }, 422);
  }
  if (password.length < 8) {
    return c.json({ message: "Password baru minimal 8 karakter." }, 422);
  }
  if (password !== confirmation) {
    return c.json({ message: "Konfirmasi password baru tidak sama." }, 422);
  }

  const record = await c.env.DB.prepare(
    "SELECT email, token, created_at FROM password_reset_tokens WHERE email = ?"
  )
    .bind(email)
    .first();

  if (!record) {
    return c.json({ message: "Kode reset tidak ditemukan atau sudah tidak berlaku." }, 422);
  }

  const ageMs = Date.now() - new Date(String(record.created_at)).getTime();
  if (ageMs > 15 * 60 * 1000) {
    await c.env.DB.prepare("DELETE FROM password_reset_tokens WHERE email = ?").bind(email).run();
    return c.json({ message: "Kode reset sudah kedaluwarsa (lebih dari 15 menit)." }, 422);
  }

  const candidateHash = await sha256Hex(code);
  if (!constantTimeEqual(String(record.token), candidateHash)) {
    return c.json({ message: "Kode verifikasi tidak sesuai." }, 422);
  }

  const user = (await c.env.DB.prepare("SELECT id FROM admin_users WHERE email = ?")
    .bind(email)
    .first()) as AdminUserRow | null;
  if (!user) {
    return c.json({ message: "Akun admin tidak ditemukan." }, 404);
  }

  const newHash = await hashPassword(password);
  await c.env.DB.prepare(
    "UPDATE admin_users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?"
  )
    .bind(newHash, user.id)
    .run();

  await c.env.DB.prepare("DELETE FROM password_reset_tokens WHERE email = ?").bind(email).run();
  await c.env.DB.prepare("DELETE FROM admin_tokens WHERE user_id = ?").bind(user.id).run();

  return c.json({
    message: "Password admin berhasil diperbarui. Silakan masuk menggunakan password baru Anda.",
  });
});

// Admin Auth Middleware
app.use("/api/v1/admin/*", async (c, next) => {
  const path = c.req.path;
  if (
    path.endsWith("/admin/login") ||
    path.endsWith("/admin/forgot-password") ||
    path.endsWith("/admin/reset-password")
  ) {
    return next();
  }

  const authHeader = c.req.header("Authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return c.json({ message: "Sesi admin tidak ditemukan. Silakan masuk kembali." }, 401);
  }

  const tokenHash = await sha256Hex(match[1].trim());
  const tokenRow = (await c.env.DB.prepare("SELECT * FROM admin_tokens WHERE token_hash = ?")
    .bind(tokenHash)
    .first()) as AdminTokenRow | null;

  if (!tokenRow || new Date(tokenRow.expires_at).getTime() < Date.now()) {
    if (tokenRow) {
      await c.env.DB.prepare("DELETE FROM admin_tokens WHERE id = ?").bind(tokenRow.id).run();
    }
    return c.json({ message: "Sesi admin telah berakhir. Silakan masuk kembali." }, 401);
  }

  const user = (await c.env.DB.prepare("SELECT * FROM admin_users WHERE id = ?")
    .bind(tokenRow.user_id)
    .first()) as AdminUserRow | null;

  if (!user) {
    return c.json({ message: "Akun admin tidak ditemukan." }, 401);
  }

  c.set("adminUser", user);
  c.set("adminToken", tokenRow);
  await next();
});

app.get("/api/v1/admin/me", (c) => {
  const user = c.get("adminUser");
  const token = c.get("adminToken");
  return c.json({
    admin: { name: user.name, email: user.email },
    expires_at: token.expires_at,
  });
});

app.post("/api/v1/admin/logout", async (c) => {
  const token = c.get("adminToken");
  await c.env.DB.prepare("DELETE FROM admin_tokens WHERE id = ?").bind(token.id).run();
  return c.json({ message: "Anda telah keluar dari dashboard admin." });
});

app.post("/api/v1/admin/change-password", async (c) => {
  const user = c.get("adminUser");
  const currentToken = c.get("adminToken");
  const body = await c.req.json().catch(() => null);
  const currentPwd = String(body?.current_password || "");
  const newPwd = String(body?.new_password || "");
  const confirmPwd = String(body?.new_password_confirmation || "");

  if (newPwd.length < 8 || newPwd !== confirmPwd) {
    return c.json({ message: "Password baru minimal 8 karakter dan harus sama dengan konfirmasi." }, 422);
  }
  if (!(await verifyPassword(currentPwd, user.password_hash, c.env, user.id))) {
    return c.json({ message: "Password lama yang Anda masukkan tidak sesuai." }, 422);
  }

  const newHash = await hashPassword(newPwd);
  await c.env.DB.prepare(
    "UPDATE admin_users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?"
  )
    .bind(newHash, user.id)
    .run();

  await c.env.DB.prepare("DELETE FROM admin_tokens WHERE user_id = ? AND id != ?")
    .bind(user.id, currentToken.id)
    .run();

  return c.json({ message: "Password admin berhasil diganti." });
});

// Admin Dashboard
app.get("/api/v1/admin/dashboard", async (c) => {
  const statusFilter = (c.req.query("status") || "all").trim();
  const search = (c.req.query("search") || "").trim().toLowerCase();

  const [allBookingsRes, packagesRes, portfolioRes, financeRes] = await Promise.all([
    c.env.DB.prepare("SELECT * FROM bookings ORDER BY preferred_date DESC, id DESC").all(),
    c.env.DB.prepare("SELECT * FROM packages ORDER BY sort_order ASC, id ASC").all(),
    c.env.DB.prepare("SELECT * FROM portfolio_items ORDER BY sort_order ASC, id DESC").all(),
    c.env.DB.prepare("SELECT * FROM finance_entries ORDER BY entry_date DESC, id DESC").all(),
  ]);

  const allBookings = (allBookingsRes.results || []).map(formatBookingRow);
  const filteredBookings = allBookings.filter((b) => {
    if (statusFilter !== "all" && b.status !== statusFilter) return false;
    if (search) {
      const hay = `${b.reference_code} ${b.full_name} ${b.campus} ${b.city} ${b.whatsapp}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const nonCancelled = allBookings.filter((b) => b.status !== "cancelled");
  const grossRevenue = nonCancelled.reduce((sum, b) => sum + b.total_bill, 0);
  const totalCollected = nonCancelled.reduce((sum, b) => sum + b.amount_paid, 0);
  const totalOutstanding = nonCancelled.reduce((sum, b) => sum + b.remaining_balance, 0);

  const financeEntries = (financeRes.results || []).map((row) => ({
    id: Number(row.id),
    entry_date: String(row.entry_date),
    type: String(row.type) as "income" | "expense",
    category: String(row.category),
    title: String(row.title),
    amount: Number(row.amount || 0),
    payment_method: row.payment_method ? String(row.payment_method) : null,
    notes: row.notes ? String(row.notes) : null,
    created_at: String(row.created_at || ""),
  }));

  const manualIncome = financeEntries
    .filter((e) => e.type === "income")
    .reduce((sum, e) => sum + e.amount, 0);
  const manualExpense = financeEntries
    .filter((e) => e.type === "expense")
    .reduce((sum, e) => sum + e.amount, 0);

  return c.json({
    metrics: {
      total_bookings: allBookings.length,
      pending_bookings: allBookings.filter((b) => b.status === "pending").length,
      confirmed_bookings: allBookings.filter((b) => b.status === "confirmed").length,
      completed_bookings: allBookings.filter((b) => b.status === "completed").length,
      cancelled_bookings: allBookings.filter((b) => b.status === "cancelled").length,
      gross_revenue: grossRevenue,
      total_collected: totalCollected,
      total_outstanding: totalOutstanding,
      manual_income: manualIncome,
      manual_expense: manualExpense,
      net_cashflow: totalCollected + manualIncome - manualExpense,
    },
    bookings: filteredBookings,
    all_bookings: allBookings,
    packages: (packagesRes.results || []).map(formatPackageRow),
    portfolio: (portfolioRes.results || []).map(formatPortfolioRow),
    finance_entries: financeEntries,
  });
});

// Admin Offline Booking / Block Slot
app.post("/api/v1/admin/bookings/offline", async (c) => {
  const body = await c.req.json().catch(() => null);
  const isBlock = Boolean(body?.is_block);
  const preferredDate = String(body?.preferred_date || "").trim();
  const timeSlot = String(body?.time_slot || "").trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) || !["pagi", "siang", "sore"].includes(timeSlot)) {
    return c.json({ message: "Tanggal dan slot waktu wajib diisi dengan benar." }, 422);
  }

  const fullName = isBlock
    ? String(body?.full_name || "Slot Ditutup Admin").trim()
    : String(body?.full_name || "").trim();
  if (!fullName) {
    return c.json({ message: "Nama klien wajib diisi." }, 422);
  }

  const pkgSlug = String(body?.package_slug || "personal-packages").trim();
  const pkgRow = await c.env.DB.prepare("SELECT base_price, name FROM packages WHERE slug = ?")
    .bind(pkgSlug)
    .first();
  const packagePrice = isBlock ? 0 : Number(pkgRow?.base_price || 0);
  const amountPaid = isBlock ? 0 : Math.max(0, Number(body?.amount_paid || 0));
  const paymentStatus = isBlock
    ? "paid"
    : amountPaid >= packagePrice && packagePrice > 0
      ? "paid"
      : amountPaid > 0
        ? "dp_paid"
        : "unpaid";

  const refCode = generateRefCode(isBlock ? "BLK" : "OFF");
  const activeSlotKey = makeActiveSlotKey(preferredDate, timeSlot, "confirmed");

  try {
    await c.env.DB.prepare(
      `INSERT INTO bookings (
        reference_code, full_name, email, whatsapp, city, campus, session_type,
        package_slug, preferred_date, time_slot, active_slot_key, notes,
        status, package_price, addon_amount, discount_amount, amount_paid, payment_status, payment_method
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, 0, 0, ?, ?, ?)`
    )
      .bind(
        refCode,
        fullName,
        String(body?.email || "offline@kaviagraduation.id").trim(),
        String(body?.whatsapp || "-").trim(),
        String(body?.city || "Yogyakarta").trim(),
        String(body?.campus || (isBlock ? "Tutup / Libur" : "Offline")).trim(),
        isBlock ? "Slot Ditutup" : String(pkgRow?.name || body?.session_type || "Personal Packages"),
        pkgSlug,
        preferredDate,
        timeSlot,
        activeSlotKey,
        body?.notes ? String(body.notes).trim() : null,
        packagePrice,
        amountPaid,
        paymentStatus,
        body?.payment_method ? String(body.payment_method) : "Cash"
      )
      .run();

    return c.json(
      { message: isBlock ? "Slot berhasil ditutup." : `Booking offline ${refCode} berhasil dicatat.` },
      201
    );
  } catch (err) {
    if (String(err).includes("UNIQUE")) {
      return c.json({ message: "Slot pada tanggal dan jam tersebut sudah terisi." }, 409);
    }
    return c.json({ message: "Gagal mencatat jadwal." }, 500);
  }
});

// Admin Update Booking Details
app.patch("/api/v1/admin/bookings/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const body = await c.req.json().catch(() => null);
  const fullName = String(body?.full_name || "").trim();
  const whatsapp = String(body?.whatsapp || "").trim();
  const city = String(body?.city || "Yogyakarta").trim();
  const campus = String(body?.campus || "").trim();
  const notes = body?.notes ? String(body.notes).trim() : null;

  if (!fullName || !campus) {
    return c.json({ message: "Nama klien dan kampus/venue wajib diisi." }, 422);
  }

  await c.env.DB.prepare(
    "UPDATE bookings SET full_name = ?, whatsapp = ?, city = ?, campus = ?, notes = ?, updated_at = datetime('now') WHERE id = ?"
  )
    .bind(fullName, whatsapp, city, campus, notes, id)
    .run();

  return c.json({ message: "Detail reservasi berhasil diperbarui." });
});

// Admin Update Booking Status
app.patch("/api/v1/admin/bookings/:id/status", async (c) => {
  const id = Number(c.req.param("id"));
  const body = await c.req.json().catch(() => null);
  const status = String(body?.status || "").trim();
  if (!["pending", "confirmed", "completed", "cancelled"].includes(status)) {
    return c.json({ message: "Status reservasi tidak valid." }, 422);
  }

  const existing = await c.env.DB.prepare("SELECT preferred_date, time_slot FROM bookings WHERE id = ?")
    .bind(id)
    .first();
  if (!existing) {
    return c.json({ message: "Reservasi tidak ditemukan." }, 404);
  }

  const activeSlotKey = makeActiveSlotKey(
    String(existing.preferred_date),
    String(existing.time_slot),
    status
  );

  try {
    await c.env.DB.prepare(
      "UPDATE bookings SET status = ?, active_slot_key = ?, updated_at = datetime('now') WHERE id = ?"
    )
      .bind(status, activeSlotKey, id)
      .run();
    return c.json({ message: "Status reservasi berhasil diperbarui." });
  } catch (err) {
    if (String(err).includes("UNIQUE")) {
      return c.json({ message: "Slot tersebut sudah diambil reservasi lain." }, 409);
    }
    return c.json({ message: "Gagal mengubah status reservasi." }, 500);
  }
});

// Admin Update Payment
app.patch("/api/v1/admin/bookings/:id/payment", async (c) => {
  const id = Number(c.req.param("id"));
  const body = await c.req.json().catch(() => null);
  const packagePrice = Math.max(0, Number(body?.package_price || 0));
  const addonAmount = Math.max(0, Number(body?.addon_amount || 0));
  const discountAmount = Math.max(0, Number(body?.discount_amount || 0));
  const amountPaid = Math.max(0, Number(body?.amount_paid || 0));
  const rawPaymentStatus = String(body?.payment_status || "unpaid");
  if (!["unpaid", "dp_paid", "paid", "refunded"].includes(rawPaymentStatus)) {
    return c.json({ message: "Status pembayaran tidak valid." }, 422);
  }
  const paymentStatus = rawPaymentStatus;
  const paymentMethod = body?.payment_method ? String(body.payment_method) : null;
  const paidAt = amountPaid > 0 ? new Date().toISOString() : null;

  await c.env.DB.prepare(
    `UPDATE bookings SET
      package_price = ?, addon_amount = ?, discount_amount = ?, amount_paid = ?,
      payment_status = ?, payment_method = ?, paid_at = COALESCE(paid_at, ?),
      updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(packagePrice, addonAmount, discountAmount, amountPaid, paymentStatus, paymentMethod, paidAt, id)
    .run();

  return c.json({ message: "Pembayaran berhasil dicatat." });
});

// Admin Delete Booking
app.delete("/api/v1/admin/bookings/:id", async (c) => {
  const id = Number(c.req.param("id"));
  await c.env.DB.prepare("DELETE FROM bookings WHERE id = ?").bind(id).run();
  return c.json({ message: "Reservasi berhasil dihapus dan slot telah dibuka kembali." });
});

// Admin Packages CRUD
app.post("/api/v1/admin/packages", async (c) => {
  const body = await c.req.json().catch(() => null);
  const name = String(body?.name || "").trim();
  const tierCode = String(body?.tier_code || "1 WISUDAWAN").trim();
  const durationLabel = String(body?.duration_label || "60 Menit").trim();
  const priceLabel = String(body?.price_label || "").trim();
  const basePrice = Math.max(0, Number(body?.base_price || 0));
  const summary = String(body?.summary || "").trim();
  const deliverables = Array.isArray(body?.deliverables) ? body.deliverables : [];

  if (!name || !priceLabel) {
    return c.json({ message: "Nama paket dan label harga wajib diisi." }, 422);
  }

  const slug = `${slugify(name)}-${Date.now().toString(36).slice(-4)}`;
  await c.env.DB.prepare(
    `INSERT INTO packages (slug, name, tier_code, summary, duration_label, deliverables, price_label, base_price, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 99)`
  )
    .bind(slug, name, tierCode, summary, durationLabel, JSON.stringify(deliverables), priceLabel, basePrice)
    .run();

  return c.json({ message: `Paket "${name}" berhasil ditambahkan.` }, 201);
});

app.patch("/api/v1/admin/packages/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const body = await c.req.json().catch(() => null);
  const name = String(body?.name || "").trim();
  const priceLabel = String(body?.price_label || "").trim();
  const basePrice = Math.max(0, Number(body?.base_price || 0));
  const summary = String(body?.summary || "").trim();
  const deliverables = Array.isArray(body?.deliverables) ? body.deliverables : undefined;

  if (deliverables) {
    await c.env.DB.prepare(
      "UPDATE packages SET name = ?, price_label = ?, base_price = ?, summary = ?, deliverables = ?, updated_at = datetime('now') WHERE id = ?"
    )
      .bind(name, priceLabel, basePrice, summary, JSON.stringify(deliverables), id)
      .run();
  } else {
    await c.env.DB.prepare(
      "UPDATE packages SET name = ?, price_label = ?, base_price = ?, summary = ?, updated_at = datetime('now') WHERE id = ?"
    )
      .bind(name, priceLabel, basePrice, summary, id)
      .run();
  }
  return c.json({ message: "Paket berhasil diperbarui." });
});

app.delete("/api/v1/admin/packages/:id", async (c) => {
  const id = Number(c.req.param("id"));
  await c.env.DB.prepare("DELETE FROM packages WHERE id = ?").bind(id).run();
  return c.json({ message: "Paket berhasil dihapus." });
});

// Admin Portfolio CRUD (supports multipart upload stored safely as data URI in D1, max 1.5MB)
app.post("/api/v1/admin/portfolio", async (c) => {
  const form = await c.req.formData().catch(() => null);
  if (!form) {
    return c.json({ message: "Format unggah portofolio tidak valid." }, 422);
  }

  const title = String(form.get("title") || "").trim();
  const category = String(form.get("category") || "solo").trim();
  const campus = String(form.get("campus") || "").trim();
  const venue = String(form.get("venue") || "").trim();
  const city = String(form.get("city") || "Yogyakarta").trim();
  const caption = form.get("caption") ? String(form.get("caption")).trim() : null;
  const file = form.get("image") as unknown;

  if (!title || !campus || !venue) {
    return c.json({ message: "Judul, kampus, dan venue wajib diisi." }, 422);
  }

  let imagePath = "/images/kavia/tt-rumah-pesik.jpg";
  if (file && typeof file === "object" && "arrayBuffer" in file) {
    const uploaded = file as File;
    if (uploaded.size > 0) {
      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
      if (!allowedTypes.includes(uploaded.type)) {
        return c.json({ message: "Format foto harus JPG, PNG, atau WebP." }, 422);
      }
      if (uploaded.size > 1_500_000) {
        return c.json({ message: "Ukuran foto maksimal 1.5 MB untuk upload langsung." }, 422);
      }
      const bytes = new Uint8Array(await uploaded.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      imagePath = `data:${uploaded.type};base64,${btoa(binary)}`;
    }
  }

  const slug = `${slugify(title)}-${Date.now().toString(36).slice(-4)}`;
  const altText = `Foto wisuda ${title} di ${venue} oleh Kavia Graduation`;

  await c.env.DB.prepare(
    `INSERT INTO portfolio_items (slug, title, category, campus, venue, city, image_path, alt_text, caption, featured, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 99)`
  )
    .bind(slug, title, category, campus, venue, city, imagePath, altText, caption)
    .run();

  return c.json({ message: `Foto "${title}" berhasil ditambahkan ke portofolio.` }, 201);
});

app.patch("/api/v1/admin/portfolio/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const body = await c.req.json().catch(() => null);
  await c.env.DB.prepare(
    "UPDATE portfolio_items SET title = ?, category = ?, campus = ?, venue = ?, city = ?, caption = ?, updated_at = datetime('now') WHERE id = ?"
  )
    .bind(
      String(body?.title || "").trim(),
      String(body?.category || "solo").trim(),
      String(body?.campus || "").trim(),
      String(body?.venue || "").trim(),
      String(body?.city || "Yogyakarta").trim(),
      body?.caption ? String(body.caption).trim() : null,
      id
    )
    .run();
  return c.json({ message: "Foto portofolio berhasil diperbarui." });
});

app.delete("/api/v1/admin/portfolio/:id", async (c) => {
  const id = Number(c.req.param("id"));
  await c.env.DB.prepare("DELETE FROM portfolio_items WHERE id = ?").bind(id).run();
  return c.json({ message: "Foto portofolio berhasil dihapus." });
});

// Admin Finance Entries CRUD
app.post("/api/v1/admin/finance-entries", async (c) => {
  const body = await c.req.json().catch(() => null);
  const entryDate = String(body?.entry_date || todayWibIso()).trim();
  const type = body?.type === "expense" ? "expense" : "income";
  const category = String(body?.category || "Lainnya").trim();
  const title = String(body?.title || "").trim();
  const amount = Math.max(0, Number(body?.amount || 0));
  const paymentMethod = body?.payment_method ? String(body.payment_method).trim() : "Cash";
  const notes = body?.notes ? String(body.notes).trim() : null;

  if (!title || amount <= 0) {
    return c.json({ message: "Keterangan dan nominal transaksi wajib diisi." }, 422);
  }

  await c.env.DB.prepare(
    `INSERT INTO finance_entries (entry_date, type, category, title, amount, payment_method, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(entryDate, type, category, title, amount, paymentMethod, notes)
    .run();

  return c.json({ message: "Transaksi kas manual berhasil dicatat." }, 201);
});

app.patch("/api/v1/admin/finance-entries/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const body = await c.req.json().catch(() => null);
  const entryDate = String(body?.entry_date || todayWibIso()).trim();
  const type = body?.type === "expense" ? "expense" : "income";
  const category = String(body?.category || "Lainnya").trim();
  const title = String(body?.title || "").trim();
  const amount = Math.max(0, Number(body?.amount || 0));
  const paymentMethod = body?.payment_method ? String(body.payment_method).trim() : "Cash";
  const notes = body?.notes ? String(body.notes).trim() : null;

  await c.env.DB.prepare(
    `UPDATE finance_entries SET entry_date = ?, type = ?, category = ?, title = ?, amount = ?, payment_method = ?, notes = ?, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(entryDate, type, category, title, amount, paymentMethod, notes, id)
    .run();

  return c.json({ message: "Transaksi kas manual berhasil diperbarui." });
});

app.delete("/api/v1/admin/finance-entries/:id", async (c) => {
  const id = Number(c.req.param("id"));
  await c.env.DB.prepare("DELETE FROM finance_entries WHERE id = ?").bind(id).run();
  return c.json({ message: "Transaksi kas manual berhasil dihapus." });
});

export default app;
