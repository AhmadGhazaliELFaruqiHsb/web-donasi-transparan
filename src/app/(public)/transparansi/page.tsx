import {
  getPublicCampaignSummaries,
  getPublicLedger,
  getPublicOrganizations,
  verifyLedgerIntegrity,
} from "@/lib/db/ledger";
import { TransparencyExplorer } from "@/components/public/TransparencyExplorer";

export const dynamic = "force-dynamic";

export default async function TransparansiPage() {
  const [entries, campaigns, organizations, integrity] = await Promise.all([
    getPublicLedger(),
    getPublicCampaignSummaries(),
    getPublicOrganizations(),
    verifyLedgerIntegrity(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-3xl">
        <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          Laporan Keuangan Terbuka
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Catatan Pemasukan &amp; Penyaluran Dana
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
          Siapa saja dapat memantau aliran donasi per organisasi atau per
          program, membuka bukti nota pengeluaran asli, serta mengunduh laporan
          resmi kapan pun dibutuhkan.
        </p>
      </div>

      <TransparencyExplorer
        initialEntries={entries}
        campaigns={campaigns}
        organizations={organizations}
        initialIntegrity={integrity}
      />
    </div>
  );
}
