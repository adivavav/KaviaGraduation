-- Kavia Graduation D1 Schema & Seed (100% parity with Laravel backend)

CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  last_used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  email TEXT PRIMARY KEY,
  token TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS packages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tier_code TEXT NOT NULL,
  summary TEXT NOT NULL,
  duration_label TEXT NOT NULL,
  deliverables TEXT NOT NULL,
  price_label TEXT NOT NULL,
  base_price INTEGER NOT NULL DEFAULT 0,
  city_coverage TEXT NOT NULL DEFAULT 'Yogyakarta · Solo · Semarang',
  is_highlighted INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS portfolio_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  campus TEXT NOT NULL,
  venue TEXT NOT NULL,
  city TEXT NOT NULL,
  image_path TEXT NOT NULL,
  alt_text TEXT NOT NULL,
  caption TEXT,
  featured INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  city TEXT NOT NULL,
  campus TEXT NOT NULL,
  session_type TEXT NOT NULL,
  package_slug TEXT NOT NULL,
  preferred_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  active_slot_key TEXT UNIQUE,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  package_price INTEGER NOT NULL DEFAULT 0,
  addon_amount INTEGER NOT NULL DEFAULT 0,
  discount_amount INTEGER NOT NULL DEFAULT 0,
  amount_paid INTEGER NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  payment_method TEXT,
  paid_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS finance_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entry_date TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  amount INTEGER NOT NULL,
  payment_method TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_bookings_date_slot ON bookings(preferred_date, time_slot);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_finance_date ON finance_entries(entry_date);

-- Seed Default Admin (admin@kaviagraduation.id / KaviaAdmin#2026)
-- Format: sha256:<salt>:<hex> (upgraded to pbkdf2 on password change/reset)
INSERT OR IGNORE INTO admin_users (name, email, password_hash)
VALUES (
  'Admin Kavia Grads.',
  'kaviagraduation@gmail.com',
  'pbkdf2:kavia2026salt:seed_pending'
);

-- Seed 5 Official Packages
INSERT OR IGNORE INTO packages (slug, name, tier_code, summary, duration_label, deliverables, price_label, base_price, city_coverage, is_highlighted, sort_order) VALUES
('pre-post-graduation', 'Pre/Post Graduation', '1 WISUDAWAN & FAMILY', 'Sesi foto sebelum atau sesudah hari wisuda dengan suasana lebih santai bersama keluarga.', '60 Menit', '["60 Menit Unlimited Shoot","1 Lokasi Sesi","1 Wisudawan & Keluarga","All File On Drive","15 File Edit Pilihan"]', 'Start from Rp 250.000', 250000, 'Yogyakarta · Solo · Semarang', 0, 1),
('personal-packages', 'Personal Packages', '1 WISUDAWAN', 'Fokus penuh pada potret wisuda personal di area kampus atau venue heritage pilihan Anda.', '60 Menit', '["60 Menit Unlimited Shoot","1 Lokasi Sesi","1 Wisudawan","All File On Drive","20 File Edit Pilihan"]', 'Start from Rp 275.000', 275000, 'Yogyakarta · Solo · Semarang', 0, 2),
('family-packages', 'Family Packages', '1 WISUDAWAN & FAMILY', 'Abadikan kebahagiaan hari kelulusan untuk 1 wisudawan bersama orang tua dan keluarga tercinta.', '60 Menit', '["60 Menit Unlimited Shoot","1 Lokasi Sesi","1 Wisudawan & Keluarga","All File On Drive","20 File Edit Pilihan"]', 'Start from Rp 300.000', 300000, 'Yogyakarta · Solo · Semarang', 0, 3),
('couple-packages', 'Couple Packages', '2 WISUDAWAN', 'Sesi potret wisuda hangat untuk 2 wisudawan bersama pasangan atau sahabat terdekat dalam satu sesi.', '60 Menit', '["60 Menit Unlimited Shoot","1 Lokasi Sesi","2 Wisudawan / Couple","All File On Drive","25 File Edit Pilihan"]', 'Start from Rp 375.000', 375000, 'Yogyakarta · Solo · Semarang', 0, 4),
('group-session', 'Group Session', '5 WISUDAWAN', 'Dokumentasi ceria bersama sahabat satu angkatan hingga 5 wisudawan dalam satu sesi.', '60 Menit', '["60 Menit Unlimited Shoot","1 Lokasi Sesi","Maksimal 5 Wisudawan","All File On Drive","30 File Edit Pilihan"]', 'Start from Rp 550.000', 550000, 'Yogyakarta · Solo · Semarang', 0, 5);

-- Seed Authentic Kavia Portfolio
INSERT OR IGNORE INTO portfolio_items (slug, title, category, campus, venue, city, image_path, alt_text, caption, featured, sort_order) VALUES
('uii-galarasa-heritage', 'GalaRasa Heritage Session', 'heritage', 'Universitas Islam Indonesia (UII)', 'GalaRasa, Yogyakarta', 'Yogyakarta', '/images/kavia/tt-uii-galarasa.jpg', 'Potret wisuda di GalaRasa Yogyakarta oleh Kavia Graduation', 'Potret wisuda bernuansa hangat di interior heritage GalaRasa, Yogyakarta.', 1, 1),
('sekar-kedhaton-editorial', 'Sekar Kedhaton Editorial', 'indoor', 'Yogyakarta Graduation', 'Sekar Kedhaton, Kotagede', 'Yogyakarta', '/images/kavia/tt-sekar-kedhaton.jpg', 'Sesi foto wisuda editorial di Sekar Kedhaton Yogyakarta oleh Kavia Graduation', 'Komposisi editorial pencahayaan hangat dengan latar arsitektur klasik Kotagede.', 1, 2),
('uny-campus-portrait', 'UNY Campus Landmark', 'campus', 'Universitas Negeri Yogyakarta (UNY)', 'Kampus UNY, Sleman', 'Yogyakarta', '/images/kavia/tt-uny-campus.jpg', 'Foto wisuda outdoor di kampus UNY Yogyakarta oleh Kavia Graduation', 'Sesi foto wisuda outdoor di area ikonik kampus Universitas Negeri Yogyakarta.', 1, 3),
('solo-editorial-portrait', 'Solo Personal Portrait', 'solo', 'Universitas Gadjah Mada (UGM)', 'Rumah Pesik, Kotagede', 'Yogyakarta', '/images/kavia/tt-rumah-pesik.jpg', 'Potret wisuda solo di Rumah Pesik Yogyakarta oleh Kavia Graduation', 'Potret wisuda personal bergaya timeless di ruang heritage Rumah Pesik.', 1, 4),
('couple-gik-ugm-session', 'GIK UGM Couple Session', 'couple', 'Universitas Gadjah Mada (UGM)', 'Gelanggang Inovasi & Kreativitas (GIK) UGM', 'Yogyakarta', '/images/kavia/tt-couple-ugm.jpg', 'Foto wisuda couple berdua di GIK UGM Yogyakarta oleh Kavia Graduation', 'Sesi potret wisuda berdua di koridor modern Gelanggang Inovasi & Kreativitas UGM.', 1, 5),
('group-uinsuka-session', 'UIN Sunan Kalijaga Group Session', 'group', 'UIN Sunan Kalijaga Yogyakarta', 'Kampus UIN Sunan Kalijaga', 'Yogyakarta', '/images/kavia/tt-group-uinsuka.jpg', 'Foto wisuda grup bersama sahabat di UIN Sunan Kalijaga oleh Kavia Graduation', 'Momen selebrasi wisuda penuh keceriaan bersama sahabat satu angkatan di UIN Sunan Kalijaga.', 1, 6);
