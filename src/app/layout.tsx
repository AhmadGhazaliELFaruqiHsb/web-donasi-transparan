import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Peduli Kampus — Wadah Donasi Terbuka & Terpercaya",
  description:
    "Platform penggalangan dana sosial mahasiswa & masyarakat dengan laporan keuangan terbuka, kuitansi digital, dan bukti penyaluran yang bisa dilihat siapa saja.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#F7F8FA] text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900">
        {children}
      </body>
    </html>
  );
}
