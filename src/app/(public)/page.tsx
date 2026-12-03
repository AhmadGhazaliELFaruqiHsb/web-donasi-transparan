import Link from "next/link";
import {
  ShieldCheck,
  ArrowRight,
  Lock,
  FileSearch,
  CheckCircle2,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
} from "lucide-react";
import {
  getPublicCampaignSummaries,
  getPublicLedger,
  verifyLedgerIntegrity,
} from "@/lib/db/ledger";
import { CampaignCard } from "@/components/public/CampaignCard";
import { formatDateTimeId, formatRupiah } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [campaigns, ledger, integrity] = await Promise.all([
    getPublicCampaignSummaries(),
    getPublicLedger(),
    verifyLedgerIntegrity(),
  ]);

  const totalCollected = campaigns.reduce((acc, c) => acc + c.collectedAmount, 0);
  const totalDisbursed = campaigns.reduce((acc, c) => acc + c.disbursedAmount, 0);
  const totalBalance = totalCollected - totalDisbursed;
  const recentLedger = ledger.slice(0, 6);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/40 bg-teal-500/15 px-3.5 py-1.5 text-xs font-semibold text-teal-200">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                {integrity.valid
                  ? `Buku Kas Terverifikasi SHA-256 (${integrity.totalEntries} Entri Utuh)`
                  : "Audit Integritas Diperlukan"}
              </div>
              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-tight">
                Transparansi Penuh Setiap Rupiah Donasi Kampus &amp; Masyarakat
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
                Pantau aliran dana masuk dan keluar secara langsung. Setiap
                donasi via QRIS/VA, transfer manual, hingga kotak donasi fisik
                dan bukti nota penyaluran tercatat terbuka di buku kas
                anti-manipulasi dengan standar keamanan internasional.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="#program-donasi"
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-teal-400"
                >
                  Pilih Program Donasi <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  href="/transparansi"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800/70 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <FileSearch className="h-4 w-4 text-teal-300" />
                  Buka Buku Kas Publik
                </Link>
              </div>
            </div>

            {/* Live Financial Summary Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-teal-200">
                  <span>Ringkasan Kas Real-Time</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-emerald-300">
                    ● Live Audit
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="rounded-xl bg-slate-950/50 p-4">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span>Total Dana Masuk Terverifikasi</span>
                      <ArrowDownLeft className="h-4 w-4 text-emerald-400" />
                    </div>
                    <p className="tabular-nums mt-1 text-2xl font-extrabold text-emerald-300">
                      {formatRupiah(totalCollected)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-950/50 p-4">
                      <div className="flex items-center justify-between text-xs text-slate-300">
                        <span>Tersalurkan</span>
                        <ArrowUpRight className="h-4 w-4 text-rose-400" />
                      </div>
                      <p className="tabular-nums mt-1 text-lg font-bold text-rose-300">
                        {formatRupiah(totalDisbursed)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-950/50 p-4">
                      <div className="flex items-center justify-between text-xs text-slate-300">
                        <span>Sisa Saldo</span>
                        <Wallet className="h-4 w-4 text-sky-400" />
                      </div>
                      <p className="tabular-nums mt-1 text-lg font-bold text-white">
                        {formatRupiah(totalBalance)}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-[11px] leading-relaxed text-slate-300">
                  Seluruh transaksi keluar telah melalui verifikasi 2 lapis
                  (Bendahara &rarr; Auditor/Ketua) dan dilengkapi bukti nota.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Program Donasi Aktif */}
      <section
        id="program-donasi"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Program Resmi Kampus
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Program Donasi Aktif
            </h2>
          </div>
          <Link
            href="/transparansi"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            Lihat laporan lengkap semua program <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} />
          ))}
        </div>
      </section>

      {/* Mutasi Terbaru Real-Time */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Buku Kas Terbuka
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
                Arus Dana Masuk &amp; Keluar Terbaru
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Mahasiswa dan masyarakat dapat langsung memeriksa asal dana masuk
                maupun tujuan penyaluran dana keluar.
              </p>
            </div>
            <Link
              href="/transparansi"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Audit Semua Mutasi &amp; Bukti <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Waktu</th>
                    <th className="px-4 py-3">Keterangan &amp; Program</th>
                    <th className="px-4 py-3">Donatur / Penerima</th>
                    <th className="px-4 py-3">Kanal / Kategori</th>
                    <th className="px-4 py-3 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {recentLedger.map((entry) => {
                    const isOut = entry.entryType === "OUT";
                    return (
                      <tr key={entry.seqId} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                          {formatDateTimeId(entry.recordedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">
                            {entry.title}
                          </div>
                          <div className="text-xs text-slate-500">
                            {entry.campaignTitle}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-slate-700">
                          {entry.actorDisplay}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              isOut
                                ? "bg-rose-50 text-rose-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {entry.channelOrCategory}
                          </span>
                        </td>
                        <td
                          className={`tabular-nums whitespace-nowrap px-4 py-3 text-right font-bold ${
                            isOut ? "text-rose-700" : "text-emerald-700"
                          }`}
                        >
                          {isOut ? "- " : "+ "}
                          {formatRupiah(entry.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Pilar Keamanan Standar Internasional */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Keamanan Standar Internasional
          </span>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
            Dirancang Aman dari Manipulasi &amp; Serangan Siber
          </h2>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Lock,
              title: "PCI-DSS & HMAC-SHA512",
              desc: "Pembayaran diproses Payment Gateway resmi tanpa menyimpan data kartu. Webhook divalidasi signature kriptografi.",
            },
            {
              icon: ShieldCheck,
              title: "Hash-Chain Append-Only",
              desc: "Setiap mutasi buku kas terhubung dengan hash SHA-256 entri sebelumnya. Perubahan diam-diam langsung terdeteksi.",
            },
            {
              icon: CheckCircle2,
              title: "Verifikasi Maker-Checker",
              desc: "Bendahara tidak dapat menyetujui pencairan atau donasi manualnya sendiri; wajib diperiksa Auditor/Ketua dengan 2FA.",
            },
            {
              icon: FileSearch,
              title: "Privasi AES-256 & OWASP",
              desc: "Kontak donatur dienkripsi AES-256-GCM, upload bukti divalidasi magic bytes, serta dilindungi CSP & rate limiting.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3.5 text-sm font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
