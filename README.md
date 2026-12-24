<p align="center">
  <img src="./assets/readme-banner.png" alt="Kavia Graduation Platform Showcase (16:9)" width="100%" />
</p>

# Kavia Graduation — Graduation Photography & Admin Platform

Website profil, portofolio, pricelist resmi, sistem reservasi anti double-booking, serta dashboard admin operasional & laporan keuangan untuk **Kavia Graduation (`Kavia Grads.`)** yang melayani area **Yogyakarta (YK), Solo (SOC), dan Semarang (SMG)**.

- **Live Website:** https://kaviagraduation.pages.dev
- **Admin Dashboard:** https://kaviagraduation.pages.dev/admin
- **Instagram:** [@kaviagraduation](https://www.instagram.com/kaviagraduation/)
- **TikTok:** [@kavia.graduation](https://www.tiktok.com/@kavia.graduation)

---

## Fitur Utama

### Website Publik (`/`)
- **Portofolio & Lightbox Interaktif:** Filter kategori (`Heritage`, `Indoor`, `Kampus`, `Solo`, `Couple`, `Grup`) dengan slide horizontal di mobile dan tampilan lightbox penuh.
- **Pricelist Resmi & Add-ons:** 5 paket resmi (`Pre/Post Graduation`, `Personal`, `Family`, `Couple`, `Group Session`) lengkap dengan daftar fasilitas dan add-ons.
- **Cakupan Kampus & Spot Populer:** Daftar lengkap kampus PTN/PTS serta rekomendasi spot/venue wisuda untuk **Yogyakarta**, **Solo**, dan **Semarang**.
- **Kalender Reservasi Anti Double-Booking:** Slot waktu (`Pagi`, `Siang`, `Sore`) tersinkronisasi langsung dengan database **Cloudflare D1** dengan constraint `UNIQUE` agar jadwal tidak pernah bentrok.
- **Multi-Bahasa & Tema:** Pilihan bahasa **Indonesia / Inggris (`ID | EN`)** serta **Clean Light Mode** dan **Matte Navy Dark Mode** (`#1F2A44`, `#E8DCC8`, `#C6A75E`).
- **Local SEO & Rich Results:** Dilengkapi `robots.txt`, `sitemap.xml`, JSON-LD (`ProfessionalService`, `OfferCatalog`, `FAQPage`), serta halaman landing khusus kota (`/foto-wisuda-jogja`, `/foto-wisuda-solo`, `/foto-wisuda-semarang`).

### Dashboard Admin (`/admin`)
- **Responsive Desktop & Mobile App-Style (PWA):** Sidebar klasik di desktop dan Bottom Navigation Bar + Menu Cepat di mobile.
- **Manajemen Reservasi (Full CRUD):** Filter status, pencarian, detail collapsible, konfirmasi/selesai/batal (otomatis membuka kembali slot), catat pembayaran DP/Lunas, serta tombol chat WhatsApp langsung.
- **Kontrol Jadwal & Slot Offline:** Catat pesanan offline, tutup slot libur (`BLK-...`), atau kosongkan slot per tanggal.
- **Laporan Keuangan & Ekspor Excel (`.xlsx`):** Rekap pemasukan booking, buku kas manual (pemasukan & pengeluaran), laba bersih, sisa tagihan, dan ekspor 3-sheet Excel aman (anti formula injection).
- **Manajemen Paket & Portofolio:** Tambah, ubah, dan hapus paket harga maupun foto galeri secara langsung.

---

## Keamanan (OWASP Top 10:2025 & ASVS 5.0)
- **Autentikasi & Sesi:** Password di-hash menggunakan **PBKDF2-SHA256 (100.000 iterasi + random salt)** di Cloudflare Worker & **Bcrypt** di Laravel; token sesi 256-bit disimpan sebagai **SHA-256 hash** dengan masa berlaku 12 jam.
- **Rate Limiting:** D1-backed rate limiter pada endpoint login dan booking (`429 Too Many Requests`).
- **Security Headers:** `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, dan CORS ketat.
- **Parameterized Queries:** 100% query database menggunakan prepared statements untuk mencegah SQL Injection.

---

## Struktur Proyek

```text
kavia-graduation/
├── frontend/       # Next.js 16 (App Router, TypeScript, Tailwind CSS, PWA) -> Cloudflare Pages
├── worker-api/     # Cloudflare Workers (Hono + TypeScript + D1 SQLite)   -> Production API
├── backend/        # Laravel 13 (PHP 8.4 + SQLite + PHPUnit tests)        -> Local / PHP Backend
└── assets/         # Banner & visual aset README
```

---

## Menjalankan Secara Lokal

### 1. Frontend (`Next.js`)
```bash
cd frontend
npm install
npm run dev
```

### 2. Backend Cloudflare Worker (`Hono + D1`)
```bash
cd worker-api
npm install
npm run dev
```

### 3. Backend Laravel (`PHP 8.4`)
```bash
cd backend
composer install
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8000
```
