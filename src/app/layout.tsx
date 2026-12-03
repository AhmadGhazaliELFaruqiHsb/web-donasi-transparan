import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Peduli Kampus — Platform Donasi Transparan & Terverifikasi",
  description:
    "Portal donasi resmi organisasi mahasiswa & masyarakat dengan buku kas publik real-time berantai hash SHA-256, verifikasi maker-checker, dan standar keamanan internasional.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
