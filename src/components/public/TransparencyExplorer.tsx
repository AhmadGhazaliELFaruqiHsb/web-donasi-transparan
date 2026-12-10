"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  ShieldAlert,
  Download,
  Printer,
  Search,
  Eye,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  FileText,
} from "lucide-react";
import type {
  PublicCampaignSummary,
  PublicLedgerItem,
  PublicOrganizationInfo,
} from "@/types";
import { formatDateTimeId, formatRupiah } from "@/lib/utils/format";
import { ProofModal } from "./ProofModal";

interface IntegrityInfo {
  valid: boolean;
  totalEntries: number;
  brokenAtSeqId: number | null;
  latestHash: string;
  checkedAt: string;
}

interface TransparencyExplorerProps {
  initialEntries: PublicLedgerItem[];
  campaigns: PublicCampaignSummary[];
  organizations: PublicOrganizationInfo[];
  initialIntegrity: IntegrityInfo;
}

export function TransparencyExplorer({
  initialEntries,
  campaigns,
  organizations,
  initialIntegrity,
}: TransparencyExplorerProps) {
  const [selectedOrg, setSelectedOrg] = useState("ALL");
  const [selectedCampaign, setSelectedCampaign] = useState("ALL");
  const [entryType, setEntryType] = useState("ALL");
  const [search, setSearch] = useState("");
  const [integrity, setIntegrity] = useState<IntegrityInfo>(initialIntegrity);
  const [verifying, setVerifying] = useState(false);

  const [modalItem, setModalItem] = useState<PublicLedgerItem | null>(null);

  const visibleCampaigns = useMemo(() => {
    if (selectedOrg === "ALL") return campaigns;
    return campaigns.filter((c) => c.organizationId === selectedOrg);
  }, [campaigns, selectedOrg]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialEntries.filter((e) => {
      if (selectedOrg !== "ALL" && e.organizationId !== selectedOrg) {
        return false;
      }
      if (selectedCampaign !== "ALL" && e.campaignId !== selectedCampaign) {
        return false;
      }
      if (entryType !== "ALL" && e.entryType !== entryType) {
        return false;
      }
      if (q) {
        const hay =
          `${e.title} ${e.actorDisplay} ${e.referenceCode} ${e.channelOrCategory} ${e.campaignTitle} ${e.organizationShortName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialEntries, selectedOrg, selectedCampaign, entryType, search]);

  const metrics = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const item of filtered) {
      if (item.entryType === "IN") totalIn += item.amount;
      else if (item.entryType === "OUT") totalOut += item.amount;
      else totalIn += item.amount;
    }
    return { totalIn, totalOut, net: totalIn - totalOut };
  }, [filtered]);

  async function handleVerifyIntegrity() {
    setVerifying(true);
    try {
      const res = await fetch("/api/public/ledger/verify", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as IntegrityInfo;
        setIntegrity(data);
      }
    } finally {
      setVerifying(false);
    }
  }

  const exportUrl = `/api/public/ledger/export?organizationId=${encodeURIComponent(
    selectedOrg
  )}&campaignId=${encodeURIComponent(selectedCampaign)}&entryType=${encodeURIComponent(
    entryType
  )}`;

  const lpjUrl =
    selectedCampaign !== "ALL"
      ? `/transparansi/lpj?campaignId=${encodeURIComponent(selectedCampaign)}`
      : selectedOrg !== "ALL"
        ? `/transparansi/lpj?organizationId=${encodeURIComponent(selectedOrg)}`
        : "/transparansi/lpj";

  return (
    <div className="space-y-8">
      {/* Banner Integritas Hash-Chain */}
      <div
        className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 md:flex-row md:items-center ${
          integrity.valid
            ? "border-emerald-200 bg-emerald-50/80"
            : "border-rose-300 bg-rose-50"
        }`}
      >
        <div className="flex items-start gap-3.5">
          {integrity.valid ? (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <ShieldCheck className="h-6 w-6" />
            </div>
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
              <ShieldAlert className="h-6 w-6" />
            </div>
          )}
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {integrity.valid
                ? "Integritas Buku Kas Terverifikasi (SHA-256 Hash Chain Utuh)"
                : `PERINGATAN: Deteksi Ketidaksesuaian Hash pada Entri #${integrity.brokenAtSeqId}`}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Total <strong>{integrity.totalEntries}</strong> catatan transaksi
              append-only diperiksa. Hash terbaru:{" "}
              <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px] text-emerald-900">
                {integrity.latestHash.slice(0, 24)}...
              </code>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleVerifyIntegrity}
          disabled={verifying}
          className="no-print inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-xs font-bold text-emerald-800 shadow-xs transition hover:bg-emerald-100 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${verifying ? "animate-spin" : ""}`} />
          Verifikasi Ulang Hash Sekarang
        </button>
      </div>

      {/* Ringkasan KPI Mutasi */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Total Dana Masuk (Sesuai Filter)</span>
            <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-emerald-700">
            {formatRupiah(metrics.totalIn)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Total Dana Keluar / Disalurkan</span>
            <ArrowUpRight className="h-4 w-4 text-rose-600" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-rose-700">
            {formatRupiah(metrics.totalOut)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Selisih / Saldo Tersedia</span>
            <ShieldCheck className="h-4 w-4 text-teal-600" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-slate-900">
            {formatRupiah(metrics.net)}
          </p>
        </div>
      </div>

      {/* Grafik Visual Perbandingan Masuk vs Keluar per Program */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-bold text-slate-900">
          Visualisasi Aliran Dana per Program
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Perbandingan dana terkumpul (hijau) dengan dana yang telah disalurkan
          beserta bukti nota (merah muda) di setiap program.
        </p>
        <div className="mt-5 space-y-4">
          {campaigns.map((c) => {
            const maxVal = Math.max(c.targetAmount, c.collectedAmount, 1);
            const inPct = Math.min(100, Math.round((c.collectedAmount / maxVal) * 100));
            const outPct = Math.min(100, Math.round((c.disbursedAmount / maxVal) * 100));
            return (
              <div key={c.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-800">{c.title}</span>
                  <span className="tabular-nums text-slate-600">
                    Masuk <strong className="text-emerald-700">{formatRupiah(c.collectedAmount)}</strong>{" "}
                    · Keluar <strong className="text-rose-700">{formatRupiah(c.disbursedAmount)}</strong>{" "}
                    · Sisa <strong className="text-slate-900">{formatRupiah(c.availableBalance)}</strong>
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${inPct}%` }}
                    />
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-rose-500"
                      style={{ width: `${outPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter & Tombol Ekspor */}
      <div className="no-print flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode referensi, donatur, penerima, atau keterangan..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <select
            value={selectedOrg}
            onChange={(e) => {
              setSelectedOrg(e.target.value);
              setSelectedCampaign("ALL");
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-600 focus:outline-none"
          >
            <option value="ALL">Semua UKM / Ormawa</option>
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.shortName}
              </option>
            ))}
          </select>

          <select
            value={selectedCampaign}
            onChange={(e) => setSelectedCampaign(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-600 focus:outline-none"
          >
            <option value="ALL">Semua Program</option>
            {visibleCampaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          <select
            value={entryType}
            onChange={(e) => setEntryType(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-600 focus:outline-none"
          >
            <option value="ALL">Semua Mutasi</option>
            <option value="IN">Dana Masuk (+)</option>
            <option value="OUT">Dana Keluar (-)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={lpjUrl}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <FileText className="h-3.5 w-3.5" />
            LPJ Resmi (PDF)
          </Link>
          <a
            href={exportUrl}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh CSV
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Tabel
          </button>
        </div>
      </div>

      {/* Tabel Buku Kas Publik */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3.5">No</th>
                <th className="px-4 py-3.5">Waktu &amp; Ref</th>
                <th className="px-4 py-3.5">Program &amp; Keterangan</th>
                <th className="px-4 py-3.5">Donatur / Penerima</th>
                <th className="px-4 py-3.5">Kanal / Kategori</th>
                <th className="px-4 py-3.5 text-right">Nominal</th>
                <th className="px-4 py-3.5 text-right">Saldo Total</th>
                <th className="px-4 py-3.5 text-center">Bukti</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    Tidak ada catatan mutasi yang cocok dengan filter Anda.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const isOut = item.entryType === "OUT";
                  return (
                    <tr
                      key={item.seqId}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="tabular-nums whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-slate-500">
                        #{item.seqId}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="text-xs font-medium text-slate-800">
                          {formatDateTimeId(item.recordedAt)}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {item.referenceCode}
                        </div>
                      </td>
                      <td className="max-w-xs px-4 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {item.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          <span className="font-semibold text-teal-700">
                            [{item.organizationShortName}]
                          </span>{" "}
                          {item.campaignTitle}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                        {item.actorDisplay}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isOut
                              ? "bg-rose-50 text-rose-700"
                              : "bg-teal-50 text-teal-800"
                          }`}
                        >
                          {item.channelOrCategory}
                        </span>
                      </td>
                      <td
                        className={`tabular-nums whitespace-nowrap px-4 py-3.5 text-right font-bold ${
                          isOut ? "text-rose-700" : "text-emerald-700"
                        }`}
                      >
                        {isOut ? "- " : "+ "}
                        {formatRupiah(item.amount)}
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-4 py-3.5 text-right text-xs font-semibold text-slate-800">
                        {formatRupiah(item.balanceAfter)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-center">
                        {item.proofUrl ? (
                          <button
                            type="button"
                            onClick={() => setModalItem(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                          >
                            <Eye className="h-3.5 w-3.5" /> Bukti
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setModalItem(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> Bukti Gateway
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ProofModal
        open={Boolean(modalItem)}
        onClose={() => setModalItem(null)}
        title={modalItem?.title ?? "Bukti Dokumen"}
        url={modalItem?.proofUrl ?? null}
        secondaryUrl={modalItem?.secondaryProofUrl ?? null}
        referenceCode={modalItem?.referenceCode}
        hash={modalItem?.entryHash}
        gatewayInfo={
          modalItem && !modalItem.proofUrl
            ? {
                actorDisplay: modalItem.actorDisplay,
                campaignTitle: modalItem.campaignTitle,
                channelOrCategory: modalItem.channelOrCategory,
                amount: modalItem.amount,
                recordedAt: modalItem.recordedAt,
              }
            : null
        }
      />
    </div>
  );
}
