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
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Audit Publik Real-Time Multi-UKM
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
          Buku Kas &amp; Transparansi Aliran Dana
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Seluruh mahasiswa dan masyarakat dapat memfilter transparansi per UKM
          atau per program, melihat bukti nota penyaluran, memverifikasi rantai
          hash SHA-256, serta mengunduh laporan CSV dan LPJ Resmi PDF.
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
