"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldCheck,
  Loader2,
  Printer,
  Copy,
  Check,
  History,
} from "lucide-react";
import {
  channelLabel,
  formatDateTimeId,
  formatRupiah,
  statusLabel,
} from "@/lib/utils/format";

interface LookupResult {
  referenceCode: string;
  campaignTitle: string;
  campaignSlug: string;
  donorDisplayName: string;
  isAnonymous: boolean;
  amount: number;
  channel: string;
  paymentMethod: string;
  status: string;
  rejectionReason: string | null;
  paidAt: string | null;
  createdAt: string;
  ledgerSeqId: number | null;
  ledgerHash: string | null;
  receiptQrDataUrl?: string;
  verifyUrl?: string;
}

const SAMPLE_CODES = ["DON-2026-GW001", "DON-2026-OFF001", "DON-2026-MAN009"];

export function DonationLookup() {
  const searchParams = useSearchParams();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LookupResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [recentDonation, setRecentDonation] = useState<{
    referenceCode: string;
    campaignTitle: string;
    amount: number;
  } | null>(null);

  const runSearch = useCallback(async (targetCode: string) => {
    const clean = targetCode.trim().toUpperCase();
    if (!clean) return;
    setError(null);
    setData(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/public/donations/lookup?code=${encodeURIComponent(clean)}`
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Kode tidak ditemukan.");
      }
      setData(json.donation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mencari donasi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("peduli_kampus_last_donation");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.referenceCode) {
          setRecentDonation(parsed);
        }
      }
    } catch {
      // noop
    }
    const paramCode = searchParams.get("code");
    if (paramCode) {
      const upper = paramCode.toUpperCase();
      setCode(upper);
      runSearch(upper);
    }
  }, [searchParams, runSearch]);

  return (
    <div className="mx-auto max-w-2xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(code);
        }}
        className="no-print rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <label className="block text-sm font-bold text-slate-900">
          Masukkan Kode Referensi Donasi
        </label>
        <p className="mt-1 text-xs text-slate-500">
          Kode diberikan saat Anda menyelesaikan donasi. Data kontak pribadi
          tidak ditampilkan demi privasi.
        </p>

        <div className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Contoh: DON-2026-GW001"
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 font-mono text-sm uppercase focus:border-blue-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Lacak
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Contoh kode untuk uji coba:</span>
          {SAMPLE_CODES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCode(c);
                runSearch(c);
              }}
              className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono font-semibold text-blue-700 hover:bg-blue-50"
            >
              {c}
            </button>
          ))}
        </div>

        {recentDonation && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <History className="h-3.5 w-3.5 text-blue-600" />
              Donasi terakhir dari perangkat ini:{" "}
              <strong className="font-mono text-blue-800">
                {recentDonation.referenceCode}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setCode(recentDonation.referenceCode);
                runSearch(recentDonation.referenceCode);
              }}
              className="rounded-full bg-blue-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-blue-700"
            >
              Lacak Langsung
            </button>
          </div>
        )}
      </form>

      {error && (
        <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {data && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Kuitansi Digital Resmi — Peduli Kampus
              </p>
              <div className="mt-0.5 flex items-center gap-2">
                <p className="font-mono text-xs font-bold text-blue-700">
                  {data.referenceCode}
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(data.referenceCode);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    } catch {
                      // noop
                    }
                  }}
                  className="no-print inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-200"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Salin
                    </>
                  )}
                </button>
              </div>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                {data.campaignTitle}
              </h2>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                data.status === "APPROVED"
                  ? "bg-emerald-50 text-emerald-700"
                  : data.status === "REJECTED"
                    ? "bg-rose-50 text-rose-700"
                    : "bg-amber-50 text-amber-800"
              }`}
            >
              {data.status === "APPROVED" ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : data.status === "REJECTED" ? (
                <XCircle className="h-3.5 w-3.5" />
              ) : (
                <Clock className="h-3.5 w-3.5" />
              )}
              {statusLabel(data.status)}
            </span>
          </div>

          <div className="mt-5 flex flex-col justify-between gap-6 sm:flex-row">
            <dl className="grid flex-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Nama Tampilan Publik</dt>
                <dd className="font-semibold text-slate-900">
                  {data.isAnonymous ? "Anonim" : data.donorDisplayName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Nominal Donasi</dt>
                <dd className="tabular-nums font-extrabold text-blue-700">
                  {formatRupiah(data.amount)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Jalur &amp; Metode</dt>
                <dd className="font-medium text-slate-800">
                  {channelLabel(data.channel)} ({data.paymentMethod})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Waktu Tercatat</dt>
                <dd className="font-medium text-slate-800">
                  {formatDateTimeId(data.paidAt || data.createdAt)}
                </dd>
              </div>
            </dl>

            {data.receiptQrDataUrl && (
              <div className="flex shrink-0 flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                <img
                  src={data.receiptQrDataUrl}
                  alt="QR Verifikasi Kuitansi"
                  className="h-28 w-28 rounded-lg bg-white p-1"
                />
                <span className="mt-1.5 text-[10px] font-semibold text-slate-500">
                  Pindai untuk Verifikasi
                </span>
              </div>
            )}
          </div>

          {data.rejectionReason && (
            <div className="mt-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-800">
              <strong>Alasan Penolakan:</strong> {data.rejectionReason}
            </div>
          )}

          {data.ledgerHash && (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                <ShieldCheck className="h-4 w-4" />
                Tercatat Permanen di Laporan Keuangan Terbuka (Catatan #{data.ledgerSeqId})
              </div>
              <details className="mt-2 text-[11px] text-emerald-900">
                <summary className="cursor-pointer font-semibold underline-offset-2 hover:underline">
                  Lihat Kode Keaslian Catatan
                </summary>
                <p className="mt-1 break-all font-mono text-[10px] text-emerald-800">
                  {data.ledgerHash}
                </p>
              </details>
            </div>
          )}

          <div className="no-print mt-5 flex justify-end border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak / Simpan Kuitansi (PDF)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
