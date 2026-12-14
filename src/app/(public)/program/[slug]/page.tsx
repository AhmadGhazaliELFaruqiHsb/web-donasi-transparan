import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Users,
  CheckCircle2,
  Heart,
  FileText,
  ExternalLink,
  Clock,
} from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import {
  getPublicCampaignSummaries,
  getPublicLedger,
} from "@/lib/db/ledger";
import { getOrgSettings } from "@/lib/db/settings";
import { CampaignBanner } from "@/components/public/CampaignBanner";
import { DonationForm } from "@/components/public/DonationForm";
import {
  formatDateTimeId,
  formatRupiah,
  formatShortDateId,
} from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function CampaignDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const campaigns = await getPublicCampaignSummaries();
  const campaign = campaigns.find((c) => c.slug === slug);

  if (!campaign) {
    notFound();
  }

  const [ledgerEntries, approvedDisbursements, donorMessages, settings] =
    await Promise.all([
      getPublicLedger({ campaignId: campaign.id }),
      prisma.disbursement.findMany({
        where: { campaignId: campaign.id, status: "APPROVED" },
        orderBy: { disbursedAt: "desc" },
        include: {
          approvedBy: { select: { name: true } },
        },
      }),
      prisma.donation.findMany({
        where: { campaignId: campaign.id, status: "APPROVED" },
        orderBy: { paidAt: "desc" },
        take: 12,
        select: {
          id: true,
          donorDisplayName: true,
          isAnonymous: true,
          amount: true,
          message: true,
          paidAt: true,
          createdAt: true,
        },
      }),
      getOrgSettings(),
    ]);

  const pct = Math.min(
    100,
    campaign.targetAmount > 0
      ? Math.round((campaign.collectedAmount / campaign.targetAmount) * 100)
      : 0
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
        </Link>
        <Link
          href={`/transparansi/lpj?campaignId=${encodeURIComponent(campaign.id)}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
        >
          <FileText className="h-3.5 w-3.5" />
          Buka LPJ Resmi Program (PDF)
        </Link>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Kiri: Detail Program, Linimasa Penyaluran, Dinding Doa & Mutasi */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="p-4 pb-0 sm:p-6 sm:pb-0">
              <CampaignBanner
                category={campaign.category}
                title={campaign.title}
              />
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />{" "}
                  {campaign.organizationName} (Terverifikasi Resmi)
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5" /> {campaign.location}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Mulai{" "}
                  {formatShortDateId(campaign.startDate)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Users className="h-3.5 w-3.5" /> {campaign.donorCount} donasi
                </span>
              </div>

              <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {campaign.title}
              </h1>

              {/* Progres Keuangan Program */}
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <span className="text-xs font-medium text-slate-500">
                      Dana Terkumpul
                    </span>
                    <p className="tabular-nums text-2xl font-extrabold text-blue-700">
                      {formatRupiah(campaign.collectedAmount)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500">
                      Target {formatRupiah(campaign.targetAmount)}
                    </span>
                    <p className="tabular-nums text-sm font-bold text-slate-800">
                      {pct}% tercapai
                    </p>
                  </div>
                </div>

                <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-3.5 text-sm">
                  <div>
                    <span className="block text-xs text-slate-500">
                      Sudah Disalurkan ({campaign.disbursementCount} tahap)
                    </span>
                    <span className="tabular-nums font-bold text-rose-700">
                      {formatRupiah(campaign.disbursedAmount)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-slate-500">
                      Sisa Saldo Program
                    </span>
                    <span className="tabular-nums font-bold text-emerald-700">
                      {formatRupiah(campaign.availableBalance)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h2 className="text-base font-bold text-slate-900">
                  Deskripsi &amp; Mekanisme Penyaluran
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {campaign.description}
                </p>
              </div>
            </div>
          </div>

          {/* Linimasa Kabar Penyaluran Dana */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Linimasa Kabar Penyaluran Dana
                </h2>
                <p className="text-xs text-slate-500">
                  Setiap pencairan disetujui Pemeriksa dan disertai bukti nota
                  resmi.
                </p>
              </div>
              <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">
                {approvedDisbursements.length} Penyaluran
              </span>
            </div>

            {approvedDisbursements.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
                Belum ada penyaluran dana pada program ini. Dana yang terkumpul
                masih tersimpan utuh di rekening resmi organisasi.
              </div>
            ) : (
              <ol className="mt-5 space-y-5 border-l-2 border-blue-200 pl-5">
                {approvedDisbursements.map((dis) => (
                  <li key={dis.id} className="relative">
                    <span className="absolute -left-[27px] top-1 flex h-3.5 w-3.5 rounded-full border-2 border-white bg-blue-600 shadow-xs" />
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDateTimeId(dis.disbursedAt)}
                        </span>
                        <span className="tabular-nums rounded-lg bg-rose-50 px-2.5 py-0.5 text-xs font-extrabold text-rose-700">
                          - {formatRupiah(Number(dis.amount))}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                        {dis.recipientName}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {dis.description}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500">
                        <span>
                          Disahkan oleh:{" "}
                          <strong className="text-slate-700">
                            {dis.approvedBy?.name || "Pemeriksa Organisasi"}
                          </strong>{" "}
                          ({dis.referenceCode})
                        </span>
                        {dis.receiptUrl && (
                          <a
                            href={dis.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-blue-700 hover:underline"
                          >
                            Lihat Bukti Nota{" "}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Dinding Doa & Dukungan Donatur */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-rose-500" />
              <h2 className="text-base font-bold text-slate-900">
                Dinding Doa &amp; Dukungan Donatur
              </h2>
            </div>

            {donorMessages.length === 0 ? (
              <p className="mt-4 text-center text-xs text-slate-500">
                Jadilah donatur pertama yang mengirimkan doa dan dukungan untuk
                program ini.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {donorMessages.map((d) => {
                  const anonDisplay = d.isAnonymous ? "Anonim" : d.donorDisplayName;
                  const initials = d.isAnonymous
                    ? "AN"
                    : d.donorDisplayName
                        .split(" ")
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase() || "")
                        .join("");
                  return (
                    <div
                      key={d.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/80 p-4"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-extrabold text-blue-800">
                          {initials || "D"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {anonDisplay}
                          </p>
                          <p className="tabular-nums text-[11px] font-semibold text-emerald-700">
                            {formatRupiah(Number(d.amount))} &middot;{" "}
                            <span className="font-normal text-slate-500">
                              {formatShortDateId(d.paidAt || d.createdAt)}
                            </span>
                          </p>
                        </div>
                      </div>
                      {d.message && (
                        <p className="mt-2.5 text-xs italic leading-relaxed text-slate-600">
                          &ldquo;{d.message}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mutasi Program Ini */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Riwayat Pemasukan &amp; Penyaluran Program Ini
              </h2>
              <Link
                href="/transparansi"
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Lihat Laporan Dana &rarr;
              </Link>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {ledgerEntries.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Belum ada mutasi tercatat pada program ini.
                </p>
              ) : (
                ledgerEntries.map((item) => {
                  const isOut = item.entryType === "OUT";
                  return (
                    <div
                      key={item.seqId}
                      className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              isOut
                                ? "bg-rose-50 text-rose-700"
                                : item.entryType === "ADJUSTMENT"
                                  ? "bg-amber-50 text-amber-800"
                                  : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {isOut
                              ? "Dana Keluar"
                              : item.entryType === "ADJUSTMENT"
                                ? "Koreksi Audit"
                                : "Dana Masuk"}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {item.referenceCode}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.actorDisplay === "Hamba Allah (Anonim)"
                            ? "Anonim"
                            : item.actorDisplay}{" "}
                          &middot; {formatDateTimeId(item.recordedAt)}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p
                          className={`tabular-nums text-sm font-extrabold ${
                            isOut ? "text-rose-700" : "text-emerald-700"
                          }`}
                        >
                          {isOut ? "- " : item.amount >= 0 ? "+ " : ""}
                          {formatRupiah(item.amount)}
                        </p>
                        {item.refType === "DONATION" &&
                        item.channelOrCategory.includes("Payment Gateway") ? (
                          <Link
                            href={`/cek-donasi?code=${encodeURIComponent(item.referenceCode)}`}
                            className="text-xs font-semibold text-blue-700 hover:underline"
                          >
                            Lihat Tanda Terima
                          </Link>
                        ) : (
                          item.proofUrl && (
                            <a
                              href={item.proofUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-semibold text-blue-700 hover:underline"
                            >
                              {isOut ? "Lihat Bukti Nota" : "Lihat Bukti Setor"}
                            </a>
                          )
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Kanan: Form Donasi Interaktif (Bisa scroll mandiri di desktop) */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1">
            <DonationForm
              campaignId={campaign.id}
              campaignTitle={campaign.title}
              campaignStatus={campaign.status}
              bankInfo={{
                bankName: campaign.organizationBankName || settings.bankName,
                bankAccount:
                  campaign.organizationBankAccount || settings.bankAccount,
                bankHolder:
                  campaign.organizationBankHolder || settings.bankHolder,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
