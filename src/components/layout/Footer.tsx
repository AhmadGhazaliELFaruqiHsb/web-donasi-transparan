import Link from "next/link";
import { CheckCircle2, FileText, HeartHandshake, ShieldCheck } from "lucide-react";
import { getOrgSettings } from "@/lib/db/settings";

export async function Footer() {
  const settings = await getOrgSettings();

  return (
    <footer className="mt-20 border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
                <HeartHandshake className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  Peduli Kampus
                </p>
                <p className="text-xs text-slate-500">{settings.orgName}</p>
              </div>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-slate-500">
              Wadah penggalangan dana sosial mahasiswa dan masyarakat dengan
              laporan keuangan terbuka. Setiap rupiah yang masuk dan setiap
              bukti penyaluran dana dapat dilihat bersama secara jujur.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Rekening Resmi Lembaga
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1">
                <FileText className="h-3.5 w-3.5 text-blue-600" />
                Nota Penyaluran Terbuka
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1">
                <ShieldCheck className="h-3.5 w-3.5 text-slate-700" />
                Privasi Donatur Terjaga
              </span>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Menu Utama
            </h3>
            <ul className="mt-3 space-y-2.5 text-xs">
              <li>
                <Link href="/" className="transition hover:text-blue-600">
                  Daftar Program Donasi
                </Link>
              </li>
              <li>
                <Link
                  href="/transparansi"
                  className="transition hover:text-blue-600"
                >
                  Laporan Keuangan &amp; Nota
                </Link>
              </li>
              <li>
                <Link
                  href="/cek-donasi"
                  className="transition hover:text-blue-600"
                >
                  Cek Status &amp; Kuitansi Donasi
                </Link>
              </li>
              <li>
                <Link
                  href="/daftar-ukm"
                  className="transition hover:text-blue-600"
                >
                  Daftarkan Organisasi / UKM
                </Link>
              </li>
              <li>
                <Link
                  href="/tentang"
                  className="transition hover:text-blue-600"
                >
                  Tentang Kami &amp; Cara Kerja
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Rekening Resmi Utama
            </h3>
            <div className="mt-3 rounded-2xl border border-slate-200 bg-[#F7F8FA] p-4 text-xs">
              <p className="text-[11px] font-medium text-slate-500">
                {settings.bankName}
              </p>
              <p className="mt-1 font-mono text-base font-extrabold text-slate-900">
                {settings.bankAccount}
              </p>
              <p className="mt-0.5 text-slate-600">
                a.n. {settings.bankHolder}
              </p>
              <div className="mt-3 border-t border-slate-200/80 pt-2.5 text-[11px] text-slate-500">
                <p>Email: {settings.contactEmail}</p>
                <p>Sekretariat: {settings.contactAddress}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>
            © {new Date().getFullYear()} Peduli Kampus — Inisiatif Transparansi
            Dana Mahasiswa.
          </p>
          <p>Dikelola bersama secara terbuka untuk kepentingan kemanusiaan.</p>
        </div>
      </div>
    </footer>
  );
}
