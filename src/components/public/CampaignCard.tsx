import Link from "next/link";
import { ArrowUpRight, CheckCircle2, MapPin, Users } from "lucide-react";
import type { PublicCampaignSummary } from "@/types";
import { formatRupiah } from "@/lib/utils/format";
import { CampaignBanner } from "@/components/public/CampaignBanner";

export function CampaignCard({
  campaign,
}: {
  campaign: PublicCampaignSummary;
}) {
  const progress = Math.min(
    100,
    Math.round((campaign.collectedAmount / Math.max(1, campaign.targetAmount)) * 100),
  );

  const statusMeta =
    campaign.status === "ACTIVE"
      ? { label: "Sedang Berjalan", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" }
      : campaign.status === "COMPLETED"
        ? { label: "Selesai", cls: "bg-slate-100 text-slate-700 border-slate-200" }
        : { label: campaign.status, cls: "bg-amber-50 text-amber-800 border-amber-200" };

  return (
    <article className="oc-card oc-card-hover group flex flex-col overflow-hidden">
      <CampaignBanner
        category={campaign.category}
        title={campaign.title}
        compact
      />

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {campaign.organizationShortName}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.cls}`}
          >
            {statusMeta.label}
          </span>
        </div>

        <h3 className="mt-3 line-clamp-2 text-lg font-bold leading-snug text-slate-900 transition group-hover:text-blue-700">
          <Link href={`/program/${campaign.slug}`}>{campaign.title}</Link>
        </h3>

        <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{campaign.location}</span>
        </p>

        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {campaign.summary}
        </p>

        <div className="mt-auto pt-5">
          <div className="flex items-baseline justify-between text-xs">
            <div>
              <span className="tabular-nums text-base font-extrabold text-slate-900">
                {formatRupiah(campaign.collectedAmount)}
              </span>
              <span className="ml-1.5 text-slate-500">terkumpul</span>
            </div>
            <span className="tabular-nums font-bold text-blue-700">
              {progress}%
            </span>
          </div>

          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
            <span>Target {formatRupiah(campaign.targetAmount)}</span>
            <span className="inline-flex items-center gap-1 font-medium text-slate-600">
              <Users className="h-3 w-3 text-slate-400" />
              {campaign.donorCount} donasi
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-[#F7F8FA] p-3 text-[11px]">
            <div>
              <span className="block text-slate-500">Sudah Disalurkan</span>
              <span className="tabular-nums font-bold text-emerald-700">
                {formatRupiah(campaign.disbursedAmount)}
              </span>
            </div>
            <div>
              <span className="block text-slate-500">Saldo Program</span>
              <span className="tabular-nums font-bold text-slate-900">
                {formatRupiah(campaign.availableBalance)}
              </span>
            </div>
          </div>

          <Link
            href={`/program/${campaign.slug}`}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-600"
          >
            Lihat Program &amp; Berdonasi
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
