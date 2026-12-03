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

  return (
    <div className="no-print mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/transparansi"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Buku Kas
        </Link>

        <select
          value={selectedOrgId}
          onChange={(e) => {
            const val = e.target.value;
            router.push(
              val === "ALL"
                ? "/transparansi/lpj"
                : `/transparansi/lpj?organizationId=${encodeURIComponent(val)}`
            );
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-teal-600 focus:outline-none"
        >
          <option value="ALL">LPJ Gabungan — Semua UKM</option>
          {organizations.map((org) => (
            <option key={org.id} value={org.id}>
              LPJ UKM: {org.shortName}
            </option>
          ))}
        </select>

        <select
          value={selectedCampaignId}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "ALL") {
              router.push(
                selectedOrgId === "ALL"
                  ? "/transparansi/lpj"
                  : `/transparansi/lpj?organizationId=${encodeURIComponent(
                      selectedOrgId
                    )}`
              );
            } else {
              router.push(`/transparansi/lpj?campaignId=${encodeURIComponent(val)}`);
            }
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-teal-600 focus:outline-none"
        >
          <option value="ALL">Semua Program (Sesuai UKM)</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              [{c.organizationShortName}] {c.title}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <a
          href={`/api/public/ledger/export?organizationId=${encodeURIComponent(
            selectedOrgId
          )}&campaignId=${encodeURIComponent(selectedCampaignId)}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" /> Lampiran CSV
        </a>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-800"
        >
          <Printer className="h-3.5 w-3.5" /> Cetak / Simpan LPJ Resmi (PDF)
        </button>
      </div>
    </div>
  );
}
