import Link from "next/link";
import { ShieldCheck, Lock, FileCheck2, Landmark } from "lucide-react";
import { getOrgSettings } from "@/lib/db/settings";

export async function Footer() {
  const settings = await getOrgSettings();

  return (
    <footer className="mt-20 border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold text-white">
                Peduli Kampus
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              Platform donasi terbuka untuk mahasiswa dan masyarakat. Setiap
              rupiah yang masuk dan keluar tercatat pada Buku Kas Publik
              append-only dengan rantai hash SHA-256 dan bukti penyaluran yang
              dapat diaudit siapa saja.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-teal-300">
                <Lock className="h-3.5 w-3.5" /> TLS 1.3 &amp; AES-256-GCM
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-emerald-300">
                <FileCheck2 className="h-3.5 w-3.5" /> SHA-256 Hash-Chain Ledger
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-sky-300">
                PCI-DSS Gateway &amp; OWASP
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Navigasi Publik
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/" className="hover:text-teal-300">
                  Program Donasi Aktif
                </Link>
              </li>
              <li>
                <Link href="/transparansi" className="hover:text-teal-300">
                  Buku Kas &amp; Mutasi Real-Time
                </Link>
              </li>
              <li>
                <Link href="/cek-donasi" className="hover:text-teal-300">
                  Lacak Status Donasi
                </Link>
              </li>
              <li>
                <Link href="/tentang" className="hover:text-teal-300">
                  Standar Keamanan &amp; Legalitas
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Rekening Resmi Organisasi
            </h3>
            <div className="mt-3 rounded-xl border border-slate-800 bg-slate-800/60 p-3.5 text-sm">
              <div className="flex items-center gap-2 font-semibold text-white">
                <Landmark className="h-4 w-4 text-teal-400" />
                {settings.bankName}
              </div>
              <p className="mt-1 font-mono text-base font-bold text-teal-300">
                {settings.bankAccount}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                a.n. {settings.bankHolder}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} {settings.orgName}.
          </p>
          <p>Data donatur dilindungi enkripsi AES-256 sesuai prinsip UU PDP &amp; ISO 27001.</p>
        </div>
      </div>
    </footer>
  );
}
