import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Dashboard | Kavia Graduation",
  description: "Aplikasi admin manajemen reservasi, jadwal, keuangan, dan katalog Kavia Graduation.",
  manifest: "/admin-manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kavia Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
