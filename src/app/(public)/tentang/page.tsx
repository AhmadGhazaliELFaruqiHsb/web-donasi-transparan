import {
  ShieldCheck,
  Lock,
  FileCheck2,
  UserCheck,
  Server,
  Landmark,
} from "lucide-react";
import { getOrgSettings } from "@/lib/db/settings";

export const dynamic = "force-dynamic";

const SECURITY_LAYERS = [
  {
    icon: Lock,
    title: "Standar Pembayaran PCI-DSS & HMAC-SHA512",
    detail:
      "Platform tidak pernah menyimpan nomor kartu debit/kredit maupun PIN donatur. Seluruh transaksi otomatis diproses oleh Payment Gateway resmi (Midtrans/Xendit) dan diverifikasi menggunakan tanda tangan kriptografi HMAC-SHA512 serta pengecekan idempotensi agar nominal tidak dapat dipalsukan.",
  },
  {
    icon: ShieldCheck,
    title: "Buku Kas Append-Only & Rantai Hash SHA-256",
    detail:
      "Catatan mutasi dana masuk dan keluar tidak memiliki fitur hapus diam-diam. Setiap baris baru menyimpan hash SHA-256 yang mengikat hash baris sebelumnya. Jika ada manipulasi langsung di database, tombol Verifikasi Integritas Publik langsung mendeteksinya.",
  },
  {
    icon: UserCheck,
    title: "Prinsip Maker-Checker & Wajib 2FA (RFC 6238)",
    detail:
      "Seluruh akun pengelola wajib login menggunakan password hash Scrypt + kode TOTP 2FA 6 digit (Google Authenticator/Authy). Bendahara (Maker) diblokir secara sistem jika mencoba menyetujui transaksi inputannya sendiri—wajib diverifikasi Auditor/Ketua (Checker).",
  },
  {
    icon: FileCheck2,
    title: "Perlindungan OWASP Top 10 & Validasi Upload Magic Bytes",
    detail:
      "Dilengkapi Content-Security-Policy (CSP), HSTS, X-Frame-Options DENY, Rate Limiting anti brute-force, ORM parameterized queries anti SQL Injection, sanitasi CSV anti Formula Injection, serta pemeriksaan magic bytes pada setiap unggahan bukti transfer & nota.",
  },
  {
    icon: Server,
    title: "Privasi Data (ISO 27001 / GDPR / UU PDP)",
    detail:
      "Donatur dapat menyembunyikan nama sebagai Hamba Allah. Email/WhatsApp donatur dienkripsi menggunakan AES-256-GCM di database dan tidak pernah dikirim melalui endpoint publik.",
  },
  {
    icon: Landmark,
    title: "Tata Kelola & Rekening Resmi Organisasi",
    detail:
      "Penggalangan dana berada di bawah struktur resmi organisasi mahasiswa kampus menggunakan rekening khusus organisasi (bukan rekening pribadi), disertai Audit Log yang merekam seluruh aktivitas pengelola beserta alamat IP dan waktu.",
  },
];

export default async function TentangPage() {
  const settings = await getOrgSettings();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Tata Kelola &amp; Keamanan Siber
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
          Standar Keamanan Internasional &amp; Legalitas Platform
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Peduli Kampus dirancang khusus untuk memberikan rasa aman maksimal
          kepada mahasiswa, alumni, dan masyarakat umum—melindungi dana donasi
          dari serangan peretas sekaligus memastikan transparansi penuh ke mana
          setiap rupiah disalurkan.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {SECURITY_LAYERS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.detail}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-12 rounded-2xl border border-teal-200 bg-teal-50/70 p-6 sm:p-8">
        <h2 className="text-lg font-bold text-teal-950">
          Rekening Resmi &amp; Kontak Pengawas Kampus
        </h2>
        <div className="mt-4 grid gap-6 text-sm md:grid-cols-2">
          <div>
            <p className="font-semibold text-slate-900">{settings.orgName}</p>
            <p className="mt-1 text-slate-700">
              Rekening Resmi:{" "}
              <strong>
                {settings.bankName} {settings.bankAccount}
              </strong>{" "}
              a.n. {settings.bankHolder}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Sekretariat: {settings.contactAddress} &middot; Email:{" "}
              <span className="font-mono">{settings.contactEmail}</span>
            </p>
          </div>
          <div className="text-slate-700">
            <p className="font-semibold text-slate-900">
              Audit Independen &amp; Pelaporan Keamanan
            </p>
            <p className="mt-1">
              Mahasiswa dan masyarakat dapat mengunduh laporan CSV/PDF kapan
              saja dari halaman Transparansi Dana atau melaporkan indikasi
              kejanggalan kepada Dewan Perwakilan Mahasiswa (Auditor).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
