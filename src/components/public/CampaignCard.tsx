import Link from "next/link";
import { MapPin, Users, ArrowRight, CheckCircle2 } from "lucide-react";
import type { PublicCampaignSummary } from "@/types";
import { formatRupiah } from "@/lib/utils/format";
import { CampaignBanner } from "./CampaignBanner";

export function CampaignCard({ campaign }: { campaign: PublicCampaignSummary }) {
  const pct = Math.min(
    100,
    campaign.targetAmount > 0
      ? Math.round((campaign.collectedAmount / campaign.targetAmount) * 100)
      : 0
  );

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md">
      <div>
        <Link href={`/program/${campaign.slug}`} className="block">
          <CampaignBanner
            category={campaign.category}
            title={campaign.title}
            compact
          />
        </Link>

        <div className="p-6 pb-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              {campaign.organizationShortName}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              <span className="max-w-[140px] truncate">{campaign.location}</span>
            </span>
          </div>

          <h3 className="mt-2.5 text-lg font-bold leading-snug text-slate-900">
            <Link
              href={`/program/${campaign.slug}`}
              className="hover:text-teal-700"
            >
              {campaign.title}
            </Link>
          </h3>

          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
            {campaign.summary}
          </p>
        </div>
      </div>

      <div className="p-6 pt-5">
        <div className="border-t border-slate-100 pt-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Dana Terkumpul
              </p>
              <p className="tabular-nums text-lg font-extrabold text-teal-700">
                {formatRupiah(campaign.collectedAmount)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-500">
                Target {formatRupiah(campaign.targetAmount)}
              </p>
              <p className="tabular-nums text-xs font-bold text-slate-700">
                {pct}% tercapai
              </p>
            </div>
          </div>

          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
            <div>
              <span className="block text-[11px] text-slate-500">
                Sudah Disalurkan
              </span>
              <span className="tabular-nums font-bold text-rose-700">
                {formatRupiah(campaign.disbursedAmount)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-slate-500">
                Sisa Saldo Program
              </span>
              <span className="tabular-nums font-bold text-emerald-700">
                {formatRupiah(campaign.availableBalance)}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Users className="h-3.5 w-3.5" />
              {campaign.donorCount} donasi masuk
            </span>
            <Link
              href={`/program/${campaign.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
            >
              Donasi &amp; Rincian <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
