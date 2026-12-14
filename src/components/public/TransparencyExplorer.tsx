"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import type {
  PublicCampaignSummary,
  PublicLedgerItem,
  PublicOrganizationInfo,
} from "@/types";
import { formatDateTimeId, formatRupiah } from "@/lib/utils/format";
import { ProofModal } from "@/components/public/ProofModal";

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
  const router = useRouter();
  const [selectedOrgId, setSelectedOrgId] = useState<string>("ALL");
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>("ALL");
  const [entryTypeFilter, setEntryTypeFilter] = useState<string>("ALL");
  const [search, setSearch] = useState<string>("");
  const [integrity, setIntegrity] = useState<IntegrityInfo>(initialIntegrity);
  const [checkingIntegrity, setCheckingIntegrity] = useState(false);
  const [showTechDetail, setShowTechDetail] = useState(false);

  const [modalEntry, setModalEntry] = useState<PublicLedgerItem | null>(null);

  const availableCampaigns = useMemo(() => {
    if (selectedOrgId === "ALL") return campaigns;
    return campaigns.filter((c) => c.organizationId === selectedOrgId);
  }, [campaigns, selectedOrgId]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialEntries.filter((e) => {
      if (selectedOrgId !== "ALL" && e.organizationId !== selectedOrgId) {
        return false;
      }
      if (selectedCampaignId !== "ALL" && e.campaignId !== selectedCampaignId) {
        return false;
      }
      if (entryTypeFilter !== "ALL" && e.entryType !== entryTypeFilter) {
        return false;
      }
      if (q) {
        const hay = [
          e.referenceCode,
          e.title,
          e.actorDisplay,
          e.channelOrCategory,
          e.campaignTitle,
          e.organizationShortName,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    initialEntries,
    selectedOrgId,
    selectedCampaignId,
    entryTypeFilter,
    search,
  ]);

  const summary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    let totalAdjustment = 0;
    for (const e of filteredEntries) {
      if (e.entryType === "IN") totalIn += e.amount;
      else if (e.entryType === "OUT") totalOut += e.amount;
      else totalAdjustment += e.amount;
    }
    return {
      totalIn,
      totalOut,
      totalAdjustment,
      netBalance: totalIn + totalAdjustment - totalOut,
    };
  }, [filteredEntries]);

  const visibleCampaignBars = useMemo(() => {
    if (selectedCampaignId !== "ALL") {
      return campaigns.filter((c) => c.id === selectedCampaignId);
    }
    if (selectedOrgId !== "ALL") {
      return campaigns.filter((c) => c.organizationId === selectedOrgId);
    }
    return campaigns;
  }, [campaigns, selectedOrgId, selectedCampaignId]);

  async function handleRecheckIntegrity() {
    setCheckingIntegrity(true);
    try {
      const res = await fetch("/api/public/ledger/verify", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setIntegrity(data);
      }
    } finally {
      setCheckingIntegrity(false);
    }
  }

  const exportCsvUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (selectedOrgId !== "ALL") params.set("organizationId", selectedOrgId);
    if (selectedCampaignId !== "ALL")
      params.set("campaignId", selectedCampaignId);
    if (entryTypeFilter !== "ALL") params.set("entryType", entryTypeFilter);
    const qs = params.toString();
    return `/api/public/ledger/export${qs ? `?${qs}` : ""}`;
  }, [selectedOrgId, selectedCampaignId, entryTypeFilter]);

  const lpjUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (selectedOrgId !== "ALL") params.set("organizationId", selectedOrgId);
    if (selectedCampaignId !== "ALL")
      params.set("campaignId", selectedCampaignId);
    const qs = params.toString();
    return `/transparansi/lpj${qs ? `?${qs}` : ""}`;
  }, [selectedOrgId, selectedCampaignId]);

  return (
    <div className="space-y-6">
      {/* 3 Ringkasan Saldo Utama (Open Collective Budget Cards) */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="oc-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Total Dana Masuk
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <ArrowDownLeft className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-emerald-700">
            {formatRupiah(summary.totalIn)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Berdasarkan filter yang dipilih
          </p>
        </div>

        <div className="oc-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Sudah Disalurkan
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-rose-700">
            {formatRupiah(summary.totalOut)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Disertai foto nota &amp; persetujuan Pemeriksa
          </p>
        </div>

        <div className="oc-card border-blue-200 bg-gradient-to-br from-white to-blue-50/40 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-700">
              Saldo Dana Tersedia
            </span>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
              Siap Disalurkan
            </span>
          </div>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-slate-900">
            {formatRupiah(summary.netBalance)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {filteredEntries.length} catatan transaksi ditemukan
          </p>
        </div>
      </div>

      {/* Pemanfaatan Dana per Program */}
      {visibleCampaignBars.length > 0 && (
        <div className="oc-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Posisi Dana per Program
              </h2>
              <p className="text-xs text-slate-500">
                Perbandingan dana masuk dan penyaluran pada tiap program sosial
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Sudah Disalurkan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                Saldo Tersedia
              </span>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {visibleCampaignBars.map((c) => {
              const collected = Math.max(1, c.collectedAmount);
              const outPct = Math.min(
                100,
                Math.round((c.disbursedAmount / collected) * 100),
              );
              const targetPct = Math.min(
                100,
                Math.round((c.collectedAmount / Math.max(1, c.targetAmount)) * 100),
              );

              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-100 bg-[#F7F8FA] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700">
                        <Building2 className="h-3 w-3" />
                        {c.organizationShortName}
                      </span>
                      <Link
                        href={`/program/${c.slug}`}
                        className="mt-0.5 block truncate text-sm font-bold text-slate-900 hover:text-blue-700"
                      >
                        {c.title}
                      </Link>
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-700 shadow-2xs">
                      {targetPct}% target
                    </span>
                  </div>

                  <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-blue-200">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{ width: `${outPct}%` }}
                    />
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                    <span>
                      Masuk:{" "}
                      <strong className="tabular-nums text-slate-900">
                        {formatRupiah(c.collectedAmount)}
                      </strong>
                    </span>
                    <span>
                      Disalurkan:{" "}
                      <strong className="tabular-nums text-emerald-700">
                        {formatRupiah(c.disbursedAmount)}
                      </strong>
                    </span>
                    <span>
                      Sisa:{" "}
                      <strong className="tabular-nums text-blue-700">
                        {formatRupiah(c.availableBalance)}
                      </strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Panel Filter & Aksi Unduh Laporan */}
      <div className="no-print oc-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Pill Filter Jenis Transaksi ala Open Collective */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-full bg-[#F7F8FA] p-1">
            {[
              { id: "ALL", label: "Semua Catatan" },
              { id: "IN", label: "Dana Masuk" },
              { id: "OUT", label: "Penyaluran" },
              { id: "ADJUSTMENT", label: "Penyesuaian" },
            ].map((tab) => {
              const active = entryTypeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEntryTypeFilter(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={lpjUrl}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700"
            >
              <FileText className="h-3.5 w-3.5" />
              Buka LPJ Resmi
            </Link>
            <a
              href={exportCsvUrl}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              Unduh CSV
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak
            </button>
          </div>
        </div>

        <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama donatur, keperluan, atau kode..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <select
            value={selectedOrgId}
            onChange={(e) => {
              setSelectedOrgId(e.target.value);
              setSelectedCampaignId("ALL");
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">Semua Organisasi / UKM ({organizations.length})</option>
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.shortName} — {org.name}
              </option>
            ))}
          </select>

          <select
            value={selectedCampaignId}
            onChange={(e) => setSelectedCampaignId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">Semua Program Donasi ({availableCampaigns.length})</option>
            {availableCampaigns.map((c) => (
              <option key={c.id} value={c.id}>
                [{c.organizationShortName}] {c.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Daftar Catatan Transaksi */}
      <div className="oc-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-400" />
            <h2 className="text-sm font-bold text-slate-900">
              Riwayat Transaksi &amp; Bukti Nota
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500">
              Menampilkan <strong>{filteredEntries.length}</strong> transaksi
            </span>
            <button
              type="button"
              onClick={() => router.refresh()}
              className="no-print inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
              title="Ambil data transaksi terbaru dari server"
            >
              <RefreshCw className="h-3 w-3" />
              Muat Ulang Data
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-slate-100 bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Waktu &amp; Kode</th>
                <th className="px-4 py-3.5">Keterangan &amp; Program</th>
                <th className="px-4 py-3.5">Donatur / Penerima</th>
                <th className="px-4 py-3.5">Jalur / Kategori</th>
                <th className="px-4 py-3.5 text-right">Nominal</th>
                <th className="px-4 py-3.5 text-right">Saldo Kas</th>
                <th className="no-print px-5 py-3.5 text-right">Bukti</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    Tidak ada catatan transaksi yang cocok dengan filter Anda.
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => {
                  const isIn =
                    entry.entryType === "IN" ||
                    (entry.entryType === "ADJUSTMENT" && entry.amount >= 0);
                  const isGatewayDonation =
                    entry.refType === "DONATION" &&
                    entry.channelOrCategory.includes("Payment Gateway");
                  const actorLabel =
                    entry.actorDisplay === "Hamba Allah (Anonim)"
                      ? "Anonim"
                      : entry.actorDisplay;
                  const proofButtonLabel =
                    entry.entryType === "OUT"
                      ? "Lihat Nota"
                      : isGatewayDonation
                        ? "Tanda Terima"
                        : "Bukti Setor";

                  return (
                    <tr
                      key={entry.seqId}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <p className="font-medium text-slate-700">
                          {formatDateTimeId(entry.recordedAt)}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">
                          #{entry.seqId} · {entry.referenceCode}
                        </p>
                      </td>
                      <td className="max-w-xs px-4 py-3.5">
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                              isIn
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-rose-50 text-rose-600"
                            }`}
                          >
                            {isIn ? (
                              <ArrowDownLeft className="h-3.5 w-3.5" />
                            ) : (
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <div>
                            <p className="font-bold text-slate-900">
                              {entry.title}
                            </p>
                            <Link
                              href={`/program/${entry.campaignSlug}`}
                              className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline"
                            >
                              {entry.organizationShortName} · {entry.campaignTitle}
                              <ExternalLink className="h-2.5 w-2.5" />
                            </Link>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700">
                        {actorLabel}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                          {entry.channelOrCategory}
                        </span>
                      </td>
                      <td
                        className={`tabular-nums whitespace-nowrap px-4 py-3.5 text-right font-extrabold ${
                          isIn ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {isIn ? "+" : "-"}
                        {formatRupiah(Math.abs(entry.amount))}
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-700">
                        {formatRupiah(entry.balanceAfter)}
                      </td>
                      <td className="no-print whitespace-nowrap px-5 py-3.5 text-right">
                        {entry.proofUrl || entry.refType === "DONATION" ? (
                          <button
                            type="button"
                            onClick={() => setModalEntry(entry)}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Download className="h-3 w-3" />
                            {proofButtonLabel}
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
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

      {/* Strip Keaslian Catatan (Sederhana, detail teknis disembunyikan dalam toggle) */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {integrity.valid ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <ShieldAlert className="h-5 w-5 shrink-0 text-rose-600" />
            )}
            <div className="text-xs">
              <span className="font-bold text-slate-900">
                {integrity.valid
                  ? `Seluruh ${integrity.totalEntries} catatan keuangan terverifikasi utuh & tidak dapat diubah diam-diam.`
                  : `Peringatan: Ditemukan ketidaksesuaian pada catatan #${integrity.brokenAtSeqId}.`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTechDetail((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              Detail Keaslian
              <ChevronDown
                className={`h-3.5 w-3.5 transition ${showTechDetail ? "rotate-180" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={handleRecheckIntegrity}
              disabled={checkingIntegrity}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3 w-3 ${checkingIntegrity ? "animate-spin" : ""}`}
              />
              Cek Keaslian Catatan
            </button>
          </div>
        </div>

        {showTechDetail && (
          <div className="mt-3 rounded-xl border border-slate-100 bg-[#F7F8FA] p-3 text-[11px] text-slate-600">
            <p>
              Sistem mengunci setiap baris catatan secara berurutan agar riwayat
              lama tidak bisa diubah atau dihapus sepihak.
            </p>
            <p className="mt-1.5 break-all font-mono text-[11px] text-slate-500">
              Kode Pemeriksaan Terakhir: {integrity.latestHash}
            </p>
          </div>
        )}
      </div>

      <ProofModal
        open={Boolean(modalEntry)}
        onClose={() => setModalEntry(null)}
        title={modalEntry ? `${modalEntry.title} (${modalEntry.referenceCode})` : ""}
        url={
          modalEntry &&
          modalEntry.refType === "DONATION" &&
          modalEntry.channelOrCategory.includes("Payment Gateway")
            ? null
            : (modalEntry?.proofUrl ?? null)
        }
        secondaryUrl={modalEntry?.secondaryProofUrl ?? null}
        referenceCode={modalEntry?.referenceCode}
        hash={modalEntry?.entryHash}
        gatewayInfo={
          modalEntry &&
          modalEntry.refType === "DONATION" &&
          modalEntry.channelOrCategory.includes("Payment Gateway")
            ? {
                actorDisplay:
                  modalEntry.actorDisplay === "Hamba Allah (Anonim)"
                    ? "Anonim"
                    : modalEntry.actorDisplay,
                campaignTitle: modalEntry.campaignTitle,
                channelOrCategory: modalEntry.channelOrCategory,
                amount: modalEntry.amount,
                recordedAt: modalEntry.recordedAt,
              }
            : null
        }
      />
    </div>
  );
}
