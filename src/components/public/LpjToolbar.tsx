"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Printer, Download } from "lucide-react";
import type { PublicCampaignSummary, PublicOrganizationInfo } from "@/types";

export function LpjToolbar({
  organizations,
  campaigns,
  selectedOrgId,
  selectedCampaignId,
}: {
  organizations: PublicOrganizationInfo[];
  campaigns: PublicCampaignSummary[];
  selectedOrgId: string;
  selectedCampaignId: string;
}) {
  const router = useRouter();

  const currentSelection =
    selectedCampaignId !== "ALL"
      ? `CAMP:${selectedCampaignId}`
      : selectedOrgId !== "ALL"
        ? `ORG:${selectedOrgId}`
        : "ALL";

  return (
    <div className="no-print mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/transparansi"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Laporan Dana
        </Link>

        <select
          aria-label="Pilih Cakupan Laporan Pertanggungjawaban"
          value={currentSelection}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "ALL") {
              router.push("/transparansi/lpj");
            } else if (val.startsWith("ORG:")) {
              const id = val.slice(4);
              router.push(`/transparansi/lpj?organizationId=${encodeURIComponent(id)}`);
            } else if (val.startsWith("CAMP:")) {
              const id = val.slice(5);
              router.push(`/transparansi/lpj?campaignId=${encodeURIComponent(id)}`);
            }
          }}
          className="max-w-md rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
        >
          <optgroup label="Rekapitulasi Umum">
            <option value="ALL">Rekap Gabungan — Semua Organisasi &amp; Program</option>
          </optgroup>
          <optgroup label="LPJ Resmi per Organisasi / UKM">
            {organizations.map((org) => (
              <option key={org.id} value={`ORG:${org.id}`}>
                Organisasi: {org.shortName} — {org.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="LPJ Resmi per Program Donasi">
            {campaigns.map((c) => (
              <option key={c.id} value={`CAMP:${c.id}`}>
                [{c.organizationShortName}] {c.title}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <div className="flex items-center gap-2">
        <a
          href={`/api/public/ledger/export?organizationId=${encodeURIComponent(
            selectedOrgId
          )}&campaignId=${encodeURIComponent(selectedCampaignId)}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" /> Lampiran CSV
        </a>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
        >
          <Printer className="h-3.5 w-3.5" /> Cetak / Simpan LPJ Resmi (PDF)
        </button>
      </div>
    </div>
  );
}
