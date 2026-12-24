export interface PortfolioItem {
  id: number;
  slug: string;
  title: string;
  category: string;
  campus: string;
  venue: string;
  city: string;
  image_path: string;
  alt_text: string;
  caption: string | null;
  featured: boolean;
}

export interface PackageItem {
  id: number;
  slug: string;
  name: string;
  tier_code: string;
  summary: string;
  duration_label: string;
  deliverables: string[];
  price_label: string;
  city_coverage: string;
  is_highlighted: boolean;
}

export interface AddonItem {
  id: string;
  name: string;
  price_label: string;
  note: string;
}

export interface BookingProcessStep {
  step: string;
  title: string;
  detail: string;
}

export interface BrandInfo {
  name: string;
  wordmark: string;
  tagline: string;
  pillars: string[];
  cities: string[];
  instagram: string;
  instagram_handle: string;
  tiktok: string;
  tiktok_handle: string;
}

export interface CatalogResponse {
  brand: BrandInfo;
  portfolio: PortfolioItem[];
  packages: PackageItem[];
  addons?: AddonItem[];
  booking_process?: BookingProcessStep[];
  terms_summary?: string[];
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

export const VERIFIED_BRAND: BrandInfo = {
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

export const FALLBACK_PORTFOLIO: PortfolioItem[] = [
  {
    id: 1,
    slug: "uii-galarasa-heritage",
    title: "GalaRasa Heritage Session",
    category: "heritage",
    campus: "Universitas Islam Indonesia (UII)",
    venue: "GalaRasa, Yogyakarta",
    city: "Yogyakarta",
    image_path: "/images/kavia/tt-uii-galarasa.jpg",
    alt_text: "Potret wisuda di GalaRasa Yogyakarta oleh Kavia Graduation",
    caption:
      "Potret wisuda bernuansa hangat di interior heritage GalaRasa, Yogyakarta.",
    featured: true,
  },
  {
    id: 2,
    slug: "sekar-kedhaton-editorial",
    title: "Sekar Kedhaton Editorial",
    category: "indoor",
    campus: "Yogyakarta Graduation",
    venue: "Sekar Kedhaton, Kotagede",
    city: "Yogyakarta",
    image_path: "/images/kavia/tt-sekar-kedhaton.jpg",
    alt_text:
      "Sesi foto wisuda editorial di Sekar Kedhaton Yogyakarta oleh Kavia Graduation",
    caption:
      "Komposisi editorial pencahayaan hangat dengan latar arsitektur klasik Kotagede.",
    featured: true,
  },
  {
    id: 3,
    slug: "uny-campus-portrait",
    title: "UNY Campus Landmark",
    category: "campus",
    campus: "Universitas Negeri Yogyakarta (UNY)",
    venue: "Kampus UNY, Sleman",
    city: "Yogyakarta",
    image_path: "/images/kavia/tt-uny-campus.jpg",
    alt_text:
      "Foto wisuda outdoor di kampus UNY Yogyakarta oleh Kavia Graduation",
    caption:
      "Sesi foto wisuda outdoor di area ikonik kampus Universitas Negeri Yogyakarta.",
    featured: true,
  },
  {
    id: 4,
    slug: "rumah-pesik-solo-session",
    title: "Rumah Pesik Solo Portrait",
    category: "solo",
    campus: "STIE SBI & Kampus Jogja",
    venue: "Rumah Pesik, Yogyakarta",
    city: "Yogyakarta",
    image_path: "/images/kavia/ig-feed-1.jpg",
    alt_text: "Potret wisuda solo di Rumah Pesik oleh Kavia Graduation",
    caption:
      "Potret wisuda personal di arsitektur klasik Rumah Pesik Yogyakarta dengan tone hangat.",
    featured: true,
  },
  {
    id: 5,
    slug: "gik-ugm-couple-session",
    title: "GIK UGM Couple Session",
    category: "couple",
    campus: "Universitas Gadjah Mada (UGM)",
    venue: "Gelanggang Inovasi & Kreativitas UGM",
    city: "Yogyakarta",
    image_path: "/images/kavia/tt-couple-ugm.jpg",
    alt_text:
      "Foto wisuda berdua pasangan di GIK UGM Yogyakarta oleh Kavia Graduation",
    caption:
      "Merayakan hari kelulusan berdua bersama orang terkasih di koridor editorial GIK UGM.",
    featured: true,
  },
  {
    id: 6,
    slug: "uin-suka-group-session",
    title: "UIN Sunan Kalijaga Group Session",
    category: "group",
    campus: "UIN Sunan Kalijaga Yogyakarta",
    venue: "Kampus UIN Sunan Kalijaga, Yogyakarta",
    city: "Yogyakarta",
    image_path: "/images/kavia/tt-group-uinsuka.jpg",
    alt_text:
      "Foto wisuda grup satu angkatan di UIN Sunan Kalijaga oleh Kavia Graduation",
    caption:
      "Kebersamaan hangat satu angkatan merayakan kelulusan bersama sahabat di kampus UIN Sunan Kalijaga.",
    featured: true,
  },
];

export const FALLBACK_PACKAGES: PackageItem[] = [
  {
    id: 1,
    slug: "pre-post-graduation",
    name: "Pre/Post Graduation",
    tier_code: "1 WISUDAWAN & FAMILY",
    summary:
      "Sesi foto sebelum atau sesudah hari wisuda untuk 1 wisudawan bersama keluarga dengan suasana lebih santai.",
    duration_label: "60 Menit",
    deliverables: [
      "1 Wisudawan & Family",
      "Unlimited Shoot (60 Menit)",
      "1 Lokasi Sesi",
      "All File On Drive + 20 File Edit",
    ],
    price_label: "Start from Rp 250.000",
    city_coverage: "Yogyakarta, Solo, Semarang",
    is_highlighted: false,
  },
  {
    id: 2,
    slug: "personal-packages",
    name: "Personal Packages",
    tier_code: "1 WISUDAWAN",
    summary:
      "Fokus penuh pada potret wisuda personal di area kampus atau venue heritage pilihan Anda.",
    duration_label: "60 Menit",
    deliverables: [
      "1 Wisudawan",
      "Unlimited Shoot (60 Menit)",
      "1 Lokasi Sesi",
      "All File On Drive + 20 File Edit",
    ],
    price_label: "Start from Rp 275.000",
    city_coverage: "Yogyakarta, Solo, Semarang",
    is_highlighted: false,
  },
  {
    id: 3,
    slug: "family-packages",
    name: "Family Packages",
    tier_code: "1 WISUDAWAN & FAMILY",
    summary:
      "Abadikan kebahagiaan hari kelulusan untuk 1 wisudawan bersama orang tua dan keluarga tercinta.",
    duration_label: "60 Menit",
    deliverables: [
      "1 Wisudawan & Family",
      "Unlimited Shoot (60 Menit)",
      "1 Lokasi Sesi",
      "All File On Drive + 20 File Edit",
    ],
    price_label: "Start from Rp 300.000",
    city_coverage: "Yogyakarta, Solo, Semarang",
    is_highlighted: false,
  },
  {
    id: 4,
    slug: "couple-packages",
    name: "Couple Packages",
    tier_code: "2 WISUDAWAN",
    summary:
      "Sesi potret wisuda hangat untuk 2 wisudawan bersama pasangan atau sahabat terdekat dalam satu sesi.",
    duration_label: "60 Menit",
    deliverables: [
      "2 Wisudawan",
      "Unlimited Shoot (60 Menit)",
      "1 Lokasi Sesi",
      "All File On Drive + 25 File Edit",
    ],
    price_label: "Start from Rp 375.000",
    city_coverage: "Yogyakarta, Solo, Semarang",
    is_highlighted: false,
  },
  {
    id: 5,
    slug: "group-session",
    name: "Group Session",
    tier_code: "5 WISUDAWAN",
    summary:
      "Dokumentasi kelulusan seru dan elegan untuk 5 wisudawan bersama geng atau rekan satu angkatan.",
    duration_label: "60 Menit",
    deliverables: [
      "5 Wisudawan",
      "Unlimited Shoot (60 Menit)",
      "1 Lokasi Sesi",
      "All File On Drive + 30 File Edit",
    ],
    price_label: "Start from Rp 550.000",
    city_coverage: "Yogyakarta, Solo, Semarang",
    is_highlighted: false,
  },
];

export const OFFICIAL_ADDONS: AddonItem[] = [
  {
    id: "extra-person",
    name: "Tambah Orang (+ Orang)",
    price_label: "Rp 50.000",
    note: "Tambahan peserta di luar kuota paket",
  },
  {
    id: "extra-time",
    name: "Extra Time (30 Menit)",
    price_label: "Rp 150.000",
    note: "Perpanjangan durasi sesi foto",
  },
  {
    id: "extra-edit",
    name: "+ Edit Per File",
    price_label: "Rp 20.000",
    note: "Tambahan file foto edit tone Kavia",
  },
];

export const BOOKING_PROCESS_STEPS: BookingProcessStep[] = [
  {
    step: "01",
    title: "Package Details",
    detail:
      "Konsultasi dan booking tanggal sesi. DP minimal 50% untuk konfirmasi jadwal.",
  },
  {
    step: "02",
    title: "Planning",
    detail:
      "Diskusi konsep, lokasi, serta detail peserta minimal H-7 sebelum sesi.",
  },
  {
    step: "03",
    title: "The Session",
    detail:
      "Pelaksanaan sesi foto wisuda 60 menit unlimited shoot sesuai jadwal.",
  },
  {
    step: "04",
    title: "Editing",
    detail:
      "Seleksi dan editing foto dengan detail serta kualitas warna khas Kavia Grads.",
  },
  {
    step: "05",
    title: "Delivery",
    detail:
      "Hasil foto dikirim via Google Drive dalam 3 sampai 14 hari kerja (simpan maks. 30 hari).",
  },
];

export const TERMS_HIGHLIGHTS: string[] = [
  "Booking sah setelah pembayaran DP minimal 50%; pelunasan maksimal pada hari sesi atau sebelum file dikirim.",
  "Reschedule maksimal H-3 dan berlaku 1 kali perubahan jadwal; pembatalan oleh klien membuat DP hangus.",
  "Semua file asli dan hasil edit dikirim melalui Google Drive dalam 3 sampai 14 hari kerja.",
];

export const COVERAGE_BY_CITY: Record<
  string,
  { campuses: string[]; venues: string[]; note: string }
> = {
  Yogyakarta: {
    campuses: [
      "Universitas Gadjah Mada (UGM)",
      "Universitas Negeri Yogyakarta (UNY)",
      "UIN Sunan Kalijaga Yogyakarta",
      "UPN Veteran Yogyakarta",
      "Institut Seni Indonesia (ISI) Yogyakarta",
      "Politeknik ATK Yogyakarta",
      "Poltekkes Kemenkes Yogyakarta",
      "Sekolah Tinggi Pertanahan Nasional (STPN)",
      "Akademi Angkatan Udara (AAU)",
      "Universitas Islam Indonesia (UII)",
      "Universitas Muhammadiyah Yogyakarta (UMY)",
      "Universitas Ahmad Dahlan (UAD)",
      "Universitas Atma Jaya Yogyakarta (UAJY)",
      "Universitas Sanata Dharma (USD)",
      "Universitas Kristen Duta Wacana (UKDW)",
      "Universitas Teknologi Yogyakarta (UTY)",
      "Universitas Amikom Yogyakarta",
      "Universitas Mercu Buana Yogyakarta (UMBY)",
      "Universitas Sarjanawiyata Tamansiswa (UST)",
      "Universitas Janabadra (UJB)",
      "Universitas PGRI Yogyakarta (UPY)",
      "Universitas Respati Yogyakarta (UNRIYO)",
      "Universitas Proklamasi 45 (UP45)",
      "Universitas Widya Mataram (UWM)",
      "Universitas Kristen Immanuel (UKRIM)",
      "Universitas Alma Ata (UAA)",
      "Universitas Jenderal Achmad Yani Yogyakarta (Unjaya)",
      "Universitas Nahdlatul Ulama (UNU) Yogyakarta",
      "Universitas Aisyiyah Yogyakarta (UNISA)",
      "Universitas Teknologi Digital Indonesia (UTDI)",
      "IST AKPRIND Indonesia",
      "Institut Teknologi Nasional Yogyakarta (ITNY)",
      "STIE YKPN Yogyakarta",
      "STIE SBI Yogyakarta",
      "Sekolah Tinggi Pariwisata Ambarrukmo (STIPRAM)",
      "Politeknik LPP Yogyakarta",
      "Politeknik API Yogyakarta",
      "Akademi Akuntansi YKPN (AA YKPN)",
    ],
    venues: [
      "Rumah Pesik Yogyakarta",
      "Sekar Kedhaton Kotagede",
      "GalaRasa Yogyakarta",
      "Candi Tirto Raharjo",
      "Ledok Sambi",
      "Kvilee Kaliurang",
      "Ukier Plawang",
      "Kawasan Malioboro & Titik Nol Kilometer",
      "Masjid Gedhe Mataram Kotagede",
      "Jiwajawi Jogja (Bantul)",
      "Taman Sari & Keraton Yogyakarta",
      "Benteng Vredeburg Yogyakarta",
      "Kompleks Candi Prambanan & Ratu Boko",
      "Hutan Pinus Mangunan & Kalibiru",
      "Area Kaliurang & Kopi Klotok",
    ],
    note: "Melayani seluruh perguruan tinggi negeri maupun swasta serta spot heritage, kafe estetik, dan outdoor di DIY (Kota Yogyakarta, Sleman, Bantul, Kulon Progo, Gunungkidul).",
  },
  Solo: {
    campuses: [
      "Universitas Sebelas Maret (UNS)",
      "Institut Seni Indonesia (ISI) Surakarta",
      "UIN Raden Mas Said Surakarta",
      "Poltekkes Kemenkes Surakarta",
      "Universitas Muhammadiyah Surakarta (UMS)",
      "Universitas Slamet Riyadi (UNISRI)",
      "Universitas Tunas Pembangunan (UTP)",
      "Universitas Setia Budi (USB)",
      "Universitas Duta Bangsa (UDB) Surakarta",
      "Universitas Sahid Surakarta (USAHID)",
      "Universitas Islam Batik (UNIBA) Surakarta",
      "Universitas Surakarta (UNSA)",
      "Universitas Kristen Surakarta (UKS)",
      "Universitas Aisyiyah Surakarta (AISKA)",
      "Universitas Pignatelli Triputra",
      "Universitas Muhammadiyah PKU Surakarta",
      "Universitas Muhammadiyah Karanganyar (UMUKA)",
      "Universitas Widya Dharma (UNWIDHA) Klaten",
      "Universitas Boyolali (UBY)",
      "Universitas Veteran Bangun Nusantara (Univet Bantara)",
      "ITB AAS Indonesia",
      "Politeknik ATMI Surakarta",
      "Politeknik Indonusa Surakarta",
      "Politeknik Santo Paulus Surakarta",
      "STIE AUB Surakarta",
      "STMIK Sinar Dunia (SIDU)",
      "STIKES Mamba'ul 'Ulum Surakarta",
    ],
    venues: [
      "Balaikota Surakarta",
      "Kawasan Heritage Loji Gandrung & Pasar Gede",
      "Taman Balekambang Surakarta",
      "Pura Mangkunegaran & Koridor Ngarsopuro",
      "Keraton Kasunanan Surakarta Hadiningrat",
      "De Tjolomadoe (Colomadu)",
      "Kampung Batik Laweyan & Kauman",
      "Boulevard & Gedung Rektorat UNS",
      "Kafe Vintage & Kolonial Jl. Diponegoro",
    ],
    note: "Tersedia untuk seluruh kampus di Solo Raya (Surakarta, Sukoharjo, Karanganyar, Klaten, Boyolali, Sragen, Wonogiri) dengan pilihan sesi pagi, siang, atau sore.",
  },
  Semarang: {
    campuses: [
      "Universitas Diponegoro (UNDIP)",
      "Universitas Negeri Semarang (UNNES)",
      "UIN Walisongo Semarang",
      "Politeknik Negeri Semarang (POLINES)",
      "Politeknik Maritim Negeri Indonesia (POLIMARIN)",
      "Poltekkes Kemenkes Semarang",
      "Politeknik Pekerjaan Umum (Politeknik PU)",
      "Universitas Islam Sultan Agung (UNISSULA)",
      "Universitas Dian Nuswantoro (UDINUS)",
      "Universitas Katolik Soegijapranata (UNIKA)",
      "Universitas Muhammadiyah Semarang (UNIMUS)",
      "Universitas Semarang (USM)",
      "Universitas 17 Agustus 1945 (UNTAG) Semarang",
      "Universitas Stikubank (UNISBANK)",
      "Universitas PGRI Semarang (UPGRIS)",
      "Universitas Wahid Hasyim (UNWAHAS)",
      "Universitas Kristen Satya Wacana (UKSW) Salatiga",
      "Universitas STEKOM Semarang",
      "Universitas Ivet Semarang",
      "Universitas AKI Semarang",
      "Universitas Ngudi Waluyo (UNW) Ungaran",
      "Universitas Karya Husada Semarang",
      "Universitas Pandanaran Semarang",
      "STIE Bank BPD Jateng",
      "STIE Totalwin Semarang",
      "STIEPARI Semarang",
      "STIKES Telogorejo Semarang",
    ],
    venues: [
      "Openaire Resto Bar Market",
      "Kota Lama Semarang & Gereja Blenduk",
      "Lawang Sewu Semarang",
      "Klenteng Sam Poo Kong",
      "Spiegel Bar & Resto (Kota Lama)",
      "Taman Indonesia Kaya & Simpang Lima",
      "Candi Gedong Songo & Bandungan",
      "Dusun Semilir & Eling Bening",
      "Bukit Gombel & Kawasan Candi Lama",
      "Area Kampus & Venue Pilihan Klien",
    ],
    note: "Liputan foto wisuda untuk seluruh perguruan tinggi di Semarang, Ungaran, dan Salatiga dengan penjadwalan slot lebih awal.",
  },
};
