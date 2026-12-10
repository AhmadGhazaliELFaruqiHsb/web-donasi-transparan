import { GraduationCap, HeartHandshake, BookOpen, ShieldAlert } from "lucide-react";

interface CampaignBannerProps {
  category: string;
  title: string;
  compact?: boolean;
}

function getTheme(category: string) {
  switch (category) {
    case "Beasiswa Mahasiswa":
      return {
        gradient: "from-teal-800 via-emerald-700 to-cyan-800",
        accent: "bg-emerald-400/20 text-emerald-100 border-emerald-300/30",
        Icon: GraduationCap,
        tagline: "Solidaritas Pendidikan Mahasiswa",
      };
    case "Bencana Alam":
      return {
        gradient: "from-slate-800 via-amber-800 to-orange-900",
        accent: "bg-amber-300/20 text-amber-100 border-amber-200/30",
        Icon: ShieldAlert,
        tagline: "Aksi Cepat Tanggap Relawan Kampus",
      };
    case "Pendidikan":
      return {
        gradient: "from-indigo-900 via-teal-800 to-sky-800",
        accent: "bg-sky-300/20 text-sky-100 border-sky-200/30",
        Icon: BookOpen,
        tagline: "Gerakan Literasi & Desa Binaan",
      };
    default:
      return {
        gradient: "from-emerald-900 via-teal-800 to-slate-900",
        accent: "bg-teal-300/20 text-teal-100 border-teal-200/30",
        Icon: HeartHandshake,
        tagline: "Program Sosial & Kemanusiaan",
      };
  }
}

export function CampaignBanner({
  category,
  title,
  compact = false,
}: CampaignBannerProps) {
  const theme = getTheme(category);
  const Icon = theme.Icon;

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${theme.gradient} text-white ${
        compact ? "h-40 rounded-t-2xl p-5" : "h-52 rounded-2xl p-6 sm:h-60 sm:p-8"
      }`}
    >
      {/* Pola geometris dekoratif */}
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-12 left-1/3 h-40 w-40 rounded-full bg-black/20 blur-2xl"
        aria-hidden="true"
      />
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-10"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={`grid-${category.replace(/\s+/g, "-")}`}
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 28 0 L 0 0 0 28"
              fill="none"
              stroke="white"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill={`url(#grid-${category.replace(/\s+/g, "-")})`}
        />
      </svg>

      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold backdrop-blur-xs ${theme.accent}`}
          >
            <Icon className="h-3.5 w-3.5" />
            {category}
          </span>
          <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white backdrop-blur-xs">
            Terverifikasi Resmi
          </span>
        </div>

        <div className="flex items-end justify-between gap-4">
          <div className="max-w-lg">
            <p className="text-[11px] font-medium uppercase tracking-wider text-white/75">
              {theme.tagline}
            </p>
            {!compact && (
              <p className="mt-1 line-clamp-2 text-lg font-extrabold leading-snug text-white sm:text-xl">
                {title}
              </p>
            )}
          </div>
          <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xs sm:flex">
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
      </div>
    </div>
  );
}
