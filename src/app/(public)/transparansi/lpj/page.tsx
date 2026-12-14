import QRCode from "qrcode";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import {
  getPublicCampaignSummaries,
  getPublicLedger,
  getPublicOrganizations,
  verifyLedgerIntegrity,
} from "@/lib/db/ledger";
import { getOrgSettings } from "@/lib/db/settings";
import { LpjToolbar } from "@/components/public/LpjToolbar";
import {
  channelLabel,
  formatDateTimeId,
  formatRupiah,
  formatShortDateId,
} from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function LpjResmiPage({
  searchParams,
}: {
  searchParams: Promise<{ campaignId?: string; organizationId?: string }>;
}) {
  const sp = await searchParams;
  const selectedCampaignId = sp.campaignId || "ALL";
  const rawOrgId = sp.organizationId || "ALL";

  const [allOrganizations, allCampaigns, integrity, settings] =
    await Promise.all([
      getPublicOrganizations(),
      getPublicCampaignSummaries(),
      verifyLedgerIntegrity(),
      getOrgSettings(),
    ]);

  const selectedCampaign =
    selectedCampaignId === "ALL"
      ? null
      : allCampaigns.find((c) => c.id === selectedCampaignId) ?? null;

  const effectiveOrgId = selectedCampaign
    ? selectedCampaign.organizationId
    : rawOrgId;

  const selectedOrg =
    effectiveOrgId === "ALL"
      ? null
      : allOrganizations.find((o) => o.id === effectiveOrgId) ?? null;

  const [ledgerEntries, donations, disbursements] = await Promise.all([
    getPublicLedger({
      organizationId: effectiveOrgId,
      campaignId: selectedCampaignId,
    }),
    prisma.donation.findMany({
      where: {
        status: "APPROVED",
        ...(selectedCampaignId !== "ALL"
          ? { campaignId: selectedCampaignId }
          : effectiveOrgId !== "ALL"
            ? { campaign: { organizationId: effectiveOrgId } }
            : {}),
      },
      select: { channel: true, amount: true },
    }),
    prisma.disbursement.findMany({
      where: {
        status: "APPROVED",
        ...(selectedCampaignId !== "ALL"
          ? { campaignId: selectedCampaignId }
          : effectiveOrgId !== "ALL"
            ? { campaign: { organizationId: effectiveOrgId } }
            : {}),
      },
      orderBy: { disbursedAt: "asc" },
      include: {
        campaign: { select: { title: true } },
        createdBy: { select: { name: true } },
        approvedBy: { select: { name: true } },
      },
    }),
  ]);

  const scopedCampaigns = selectedCampaign
    ? [selectedCampaign]
    : effectiveOrgId !== "ALL"
      ? allCampaigns.filter((c) => c.organizationId === effectiveOrgId)
      : allCampaigns;

  const kopOrgName = selectedOrg ? selectedOrg.name : settings.orgName;
  const kopBank = selectedOrg
    ? `${selectedOrg.bankName} ${selectedOrg.bankAccount}`
    : `${settings.bankName} ${settings.bankAccount}`;
  const cleanRoleTitle = (t: string) =>
    t.replace(/\s*\((Maker|Checker)\)/gi, "").trim();

  const treasurerSigner = selectedOrg
    ? selectedOrg.treasurerName
    : settings.treasurerSignerName;
  const treasurerTitle = selectedOrg
    ? `Pencatat Dana (${selectedOrg.shortName})`
    : cleanRoleTitle(settings.treasurerSignerTitle);
  const chairSigner = selectedOrg
    ? selectedOrg.chairName
    : settings.auditorSignerName;
  const chairTitle = selectedOrg
    ? `Pemeriksa / Penyetuju (${selectedOrg.shortName})`
    : cleanRoleTitle(settings.auditorSignerTitle);

  // Breakdown dana masuk per jalur
  const inByChannel = new Map<string, { count: number; total: number }>();
  for (const d of donations) {
    const prev = inByChannel.get(d.channel) ?? { count: 0, total: 0 };
    prev.count += 1;
    prev.total += Number(d.amount);
    inByChannel.set(d.channel, prev);
  }

  // Breakdown penyaluran per kategori
  const outByCategory = new Map<string, { count: number; total: number }>();
  for (const dis of disbursements) {
    const prev = outByCategory.get(dis.category) ?? { count: 0, total: 0 };
    prev.count += 1;
    prev.total += Number(dis.amount);
    outByCategory.set(dis.category, prev);
  }

  let totalIn = 0;
  let totalOut = 0;
  let totalAdj = 0;
  for (const e of ledgerEntries) {
    if (e.entryType === "IN") totalIn += e.amount;
    else if (e.entryType === "OUT") totalOut += e.amount;
    else totalAdj += e.amount;
  }
  const endingBalance = totalIn + totalAdj - totalOut;

  const now = new Date();
  const docNumber = `LPJ-PK-${now.toISOString().slice(0, 10).replace(/-/g, "")}-${
    selectedCampaign ? selectedCampaign.slug.slice(0, 6).toUpperCase() : "ALL"
  }`;

  const baseAppUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://peduli-kampus-donasi.netlify.app"
  ).replace(/\/$/, "");
  const qrParams = new URLSearchParams();
  if (selectedCampaignId !== "ALL") {
    qrParams.set("campaignId", selectedCampaignId);
  } else if (effectiveOrgId !== "ALL") {
    qrParams.set("organizationId", effectiveOrgId);
  }
  const qrQuery = qrParams.toString();
  const qrPayload = `${baseAppUrl}/transparansi/lpj${qrQuery ? `?${qrQuery}` : ""}`;
  const qrDataUrl = await QRCode.toDataURL(qrPayload, { width: 130, margin: 1 });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <LpjToolbar
        organizations={allOrganizations}
        campaigns={allCampaigns}
        selectedOrgId={effectiveOrgId}
        selectedCampaignId={selectedCampaignId}
      />

      {/* Dokumen LPJ Resmi Siap Cetak A4 */}
      <article className="rounded-2xl border border-slate-300 bg-white p-6 shadow-sm sm:p-10 print:border-0 print:p-0 print:shadow-none">
        {/* Kop Resmi Organisasi */}
        <div className="flex flex-col justify-between gap-6 border-b-2 border-slate-900 pb-6 sm:flex-row sm:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-teal-800">
              {kopOrgName}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold uppercase tracking-tight text-slate-950">
              Laporan Pertanggungjawaban Keuangan (LPJ)
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-700">
              {selectedCampaign
                ? `Program: ${selectedCampaign.title}`
                : selectedOrg
                  ? `Rekapitulasi Keuangan Resmi ${selectedOrg.name}`
                  : "Rekapitulasi Gabungan Seluruh UKM & Program Donasi Kampus"}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
              <span>
                No. Dokumen: <strong className="font-mono">{docNumber}</strong>
              </span>
              <span>
                Tanggal Cetak: <strong>{formatDateTimeId(now)}</strong>
              </span>
              <span>
                Rekening Resmi: <strong>{kopBank}</strong>
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-center">
            <img
              src={qrDataUrl}
              alt="QR Verifikasi LPJ"
              className="h-24 w-24 bg-white p-1"
            />
            <span className="mt-1 text-[10px] font-bold text-slate-700">
              Pindai untuk Cek Versi Live
            </span>
          </div>
        </div>

        {/* Status Keutuhan Catatan */}
        <div
          className={`mt-5 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs ${
            integrity.valid
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-300 bg-rose-50 text-rose-900"
          }`}
        >
          {integrity.valid ? (
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
          ) : (
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-700" />
          )}
          <div>
            <strong>
              {integrity.valid
                ? "Status Buku Kas: VALID & UTUH (Terverifikasi Resmi)"
                : "PERINGATAN: Terdeteksi ketidaksesuaian catatan"}
            </strong>{" "}
            — Kode Pengesahan:{" "}
            <code className="font-mono">{integrity.latestHash.slice(0, 16)}...</code>
          </div>
        </div>

        {/* Bagian I: Ringkasan Neraca */}
        <section className="mt-7">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
            I. Ringkasan Neraca Aliran Dana
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-500">
                Total Penerimaan Dana
              </p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-emerald-700">
                {formatRupiah(totalIn)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-500">
                Total Penyaluran Dana
              </p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-rose-700">
                {formatRupiah(totalOut)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-500">
                Saldo Akhir Terkelola
              </p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-slate-950">
                {formatRupiah(endingBalance)}
              </p>
              {totalAdj !== 0 && (
                <p className="mt-0.5 text-[11px] text-amber-800">
                  Termasuk koreksi audit: {formatRupiah(totalAdj)}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-xs font-bold uppercase text-slate-600">
                Penerimaan per Jalur Donasi
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs">
                {Array.from(inByChannel.entries()).map(([ch, val]) => (
                  <li key={ch} className="flex justify-between gap-2">
                    <span className="text-slate-700">
                      {channelLabel(ch)} ({val.count}x)
                    </span>
                    <span className="tabular-nums font-bold text-slate-900">
                      {formatRupiah(val.total)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-xs font-bold uppercase text-slate-600">
                Penyaluran per Kategori Pengeluaran
              </h3>
              {outByCategory.size === 0 ? (
                <p className="mt-2.5 text-xs text-slate-500">
                  Belum ada realisasi pengeluaran.
                </p>
              ) : (
                <ul className="mt-2.5 space-y-2 text-xs">
                  {Array.from(outByCategory.entries()).map(([cat, val]) => (
                    <li key={cat} className="flex justify-between gap-2">
                      <span className="text-slate-700">
                        {cat} ({val.count}x)
                      </span>
                      <span className="tabular-nums font-bold text-rose-700">
                        {formatRupiah(val.total)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* Bagian II: Rekapitulasi per Program */}
        <section className="mt-8">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
            II. Rekapitulasi Saldo per Program Donasi
          </h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-100 font-bold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">Program Donasi</th>
                  <th className="px-3 py-2.5 text-right">Target</th>
                  <th className="px-3 py-2.5 text-right">Dana Masuk</th>
                  <th className="px-3 py-2.5 text-right">Tersalurkan</th>
                  <th className="px-3 py-2.5 text-right">Sisa Saldo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedCampaigns.map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">
                      {c.title}
                    </td>
                    <td className="tabular-nums px-3 py-2.5 text-right text-slate-600">
                      {formatRupiah(c.targetAmount)}
                    </td>
                    <td className="tabular-nums px-3 py-2.5 text-right font-semibold text-emerald-700">
                      {formatRupiah(c.collectedAmount)}
                    </td>
                    <td className="tabular-nums px-3 py-2.5 text-right font-semibold text-rose-700">
                      {formatRupiah(c.disbursedAmount)}
                    </td>
                    <td className="tabular-nums px-3 py-2.5 text-right font-bold text-slate-900">
                      {formatRupiah(c.availableBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bagian III: Rincian Realisasi Penyaluran Dana */}
        <section className="mt-8">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
            III. Rincian Realisasi Penyaluran Dana &amp; Referensi Nota
          </h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-100 font-bold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">Tanggal</th>
                  <th className="px-3 py-2.5">Ref Nota</th>
                  <th className="px-3 py-2.5">Penerima &amp; Uraian</th>
                  <th className="px-3 py-2.5">Verifikator</th>
                  <th className="px-3 py-2.5 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {disbursements.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-6 text-center text-slate-500"
                    >
                      Belum ada realisasi penyaluran pada cakupan LPJ ini.
                    </td>
                  </tr>
                ) : (
                  disbursements.map((dis) => (
                    <tr key={dis.id}>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">
                        {formatShortDateId(dis.disbursedAt)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono font-semibold text-teal-800">
                        {dis.referenceCode}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-slate-900">
                          {dis.recipientName} ({dis.category})
                        </div>
                        <div className="text-slate-600">{dis.description}</div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">
                        <div>Diajukan: {dis.createdBy.name}</div>
                        <div>
                          Disetujui: {dis.approvedBy?.name || "Pemeriksa / Penyetuju"}
                        </div>
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-3 py-2.5 text-right font-bold text-rose-700">
                        {formatRupiah(Number(dis.amount))}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bagian IV: Pengesahan Resmi */}
        <section className="mt-10 border-t border-slate-200 pt-6">
          <p className="text-xs leading-relaxed text-slate-600">
            Demikian Laporan Pertanggungjawaban ini disusun otomatis dari
            catatan keuangan terbuka yang terkunci berurutan dan disetujui oleh
            dua pengurus berbeda (Pencatat Dana &amp; Pemeriksa/Penyetuju). Masyarakat dapat
            memeriksa foto nota asli kapan saja melalui halaman{" "}
            <strong className="font-mono">/transparansi</strong>.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-8 text-center text-xs">
            <div>
              <p className="font-semibold text-slate-700">
                Disusun &amp; Dicatat Oleh,
              </p>
              <p className="font-bold text-slate-900">{treasurerTitle}</p>
              <div className="mx-auto mt-14 w-44 border-b border-slate-400" />
              <p className="mt-1 text-slate-600">( {treasurerSigner} )</p>
            </div>
            <div>
              <p className="font-semibold text-slate-700">
                Diaudit &amp; Disahkan Oleh,
              </p>
              <p className="font-bold text-slate-900">{chairTitle}</p>
              <div className="mx-auto mt-14 w-44 border-b border-slate-400" />
              <p className="mt-1 text-slate-600">( {chairSigner} )</p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
