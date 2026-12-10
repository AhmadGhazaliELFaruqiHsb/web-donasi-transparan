import Link from "next/link";
import {
  ArrowRight,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  FileCheck2,
  HeartHandshake,
  ReceiptText,
  Search,
  Wallet,
} from "lucide-react";
import {
  getPublicCampaignSummaries,
  getPublicLedger,
} from "@/lib/db/ledger";
import { CampaignCard } from "@/components/public/CampaignCard";
import { formatDateTimeId, formatRupiah } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

const HOW_IT_WORKS = [
  {
    step: "1",
    icon: CheckCircle2,
    title: "Pilih Program Resmi",
    desc: "Setiap organisasi mahasiswa diverifikasi dokumen resminya sebelum bisa membuka galang dana.",
  },
  {
    step: "2",
    icon: Wallet,
    title: "Donasi Mudah & Terverifikasi",
    desc: "Bisa pakai QRIS, e-wallet, atau transfer bank. Pembayaran otomatis langsung tercatat, sedangkan transfer manual diperiksa pengurus dulu sebelum tampil.",
  },
  {
    step: "3",
    icon: ReceiptText,
    title: "Setiap Pengeluaran Ada Notanya",
    desc: "Penarikan dan penyaluran bantuan wajib disertai foto struk atau nota asli yang bisa dibuka publik.",
  },
  {
    step: "4",
    icon: FileCheck2,
    title: "Laporan Bisa Diunduh Bebas",
    desc: "Donatur bisa mengecek status donasinya kapan saja dan mengunduh laporan pertanggungjawaban resmi.",
  },
];

export default async function HomePage() {
  const [campaigns, ledger] = await Promise.all([
    getPublicCampaignSummaries(),
    getPublicLedger(),
  ]);

  const totalCollected = campaigns.reduce((s, c) => s + c.collectedAmount, 0);
  const totalDisbursed = campaigns.reduce((s, c) => s + c.disbursedAmount, 0);
  const totalAvailable = campaigns.reduce((s, c) => s + c.availableBalance, 0);
  const totalDonors = campaigns.reduce((s, c) => s + c.donorCount, 0);
  const disbursedPct =
    totalCollected > 0
      ? Math.min(100, Math.round((totalDisbursed / totalCollected) * 100))
      : 0;

  const recentEntries = ledger.slice(-6).reverse();

  return (
    <div>
      {/* Hero Editorial Terang ala Open Collective */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-blue-50/90 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-emerald-50/80 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700">
              <HeartHandshake className="h-4 w-4" />
              Wadah Gotong Royong Kampus — Terbuka untuk Semua
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
              Bantu Sesama dengan Tenang,{" "}
              <span className="text-blue-600">Pantau Setiap Rupiahnya</span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
              Platform donasi bersama untuk organisasi mahasiswa dan masyarakat.
              Semua uang yang masuk, saldo tersisa, dan bukti nota penyaluran
              bantuan ditampilkan apa adanya agar amanah tetap terjaga.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#program"
                className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
              >
                Pilih Program Donasi
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/transparansi"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Lihat Laporan Dana
              </Link>
              <Link
                href="/cek-donasi"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:text-blue-700"
              >
                <Search className="h-4 w-4" />
                Cek Donasi Saya
              </Link>
            </div>
          </div>

          {/* Collective Budget Summary Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.08)]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Catatan Dana Bersama
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    Ringkasan Seluruh Program
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Terbuka Real-Time
                </span>
              </div>

              <div className="mt-5">
                <p className="text-xs font-medium text-slate-500">
                  Total Dana Terkumpul
                </p>
                <p className="tabular-nums mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                  {formatRupiah(totalCollected)}
                </p>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                  <span>Sudah Disalurkan ({disbursedPct}%)</span>
                  <span>Saldo Tersedia ({100 - disbursedPct}%)</span>
                </div>
                <div className="mt-1.5 flex h-2.5 w-full overflow-hidden rounded-full bg-blue-100">
                  <div
                    className="h-full bg-emerald-500"
                    style={{ width: `${disbursedPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-slate-100 bg-[#F7F8FA] p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Telah Disalurkan
                  </p>
                  <p className="tabular-nums mt-1 text-sm font-extrabold text-emerald-700">
                    {formatRupiah(totalDisbursed)}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-100 bg-[#F7F8FA] p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Saldo Saat Ini
                  </p>
                  <p className="tabular-nums mt-1 text-sm font-extrabold text-blue-700">
                    {formatRupiah(totalAvailable)}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span>
                  <strong className="text-slate-800">{campaigns.length}</strong>{" "}
                  Program Aktif
                </span>
                <span>
                  <strong className="text-slate-800">{totalDonors}</strong>{" "}
                  Partisipasi Donatur
                </span>
                <Link
                  href="/transparansi"
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Rincian →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cara Kerja Donasi Terbuka */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="oc-card flex flex-col p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-bold text-slate-300">
                    0{item.step}
                  </span>
                </div>
                <h2 className="mt-3.5 text-sm font-bold text-slate-900">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Daftar Program Donasi */}
      <section
        id="program"
        className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Program Kemanusiaan &amp; Sosial
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Pilih Program yang Ingin Anda Bantu
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Setiap program memiliki halaman transparansi, laporan pengeluaran,
              dan kuitansi digital tersendiri.
            </p>
          </div>
          <Link
            href="/daftar-ukm"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Daftarkan Organisasi Mahasiswa
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {campaigns.length === 0 ? (
          <div className="oc-card mt-8 p-12 text-center text-sm text-slate-500">
            Belum ada program penggalangan dana aktif saat ini.
          </div>
        ) : (
          <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        )}
      </section>

      {/* Aktivitas Kas Terbaru (Gaya Feed Open Collective) */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Catatan Keuangan Terbuka
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
              Aktivitas Pemasukan &amp; Penyaluran Terbaru
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Donasi terbaru dan pengeluaran dana yang sudah disertai bukti nota.
            </p>
          </div>
          <Link
            href="/transparansi"
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-blue-600"
          >
            Buka Semua Catatan &amp; Bukti Nota
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="oc-card mt-6 divide-y divide-slate-100 overflow-hidden">
          {recentEntries.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Belum ada aktivitas dana tercatat.
            </div>
          ) : (
            recentEntries.map((entry) => {
              const isIn =
                entry.entryType === "IN" ||
                (entry.entryType === "ADJUSTMENT" && entry.amount >= 0);
              return (
                <div
                  key={entry.seqId}
                  className="flex flex-col justify-between gap-3 px-5 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        isIn
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      {isIn ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {entry.title}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          {entry.organizationShortName}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {entry.actorDisplay} · {entry.channelOrCategory} ·{" "}
                        {formatDateTimeId(entry.recordedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 pl-12 sm:justify-end sm:pl-0">
                    <div className="text-right">
                      <p
                        className={`tabular-nums text-sm font-extrabold ${
                          isIn ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {isIn ? "+" : "-"}
                        {formatRupiah(Math.abs(entry.amount))}
                      </p>
                      <p className="tabular-nums text-[11px] text-slate-400">
                        Saldo: {formatRupiah(entry.balanceAfter)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
