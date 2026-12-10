"use client";

import Link from "next/link";
import { X, ExternalLink, ShieldCheck, CheckCircle2 } from "lucide-react";
import { formatDateTimeId, formatRupiah } from "@/lib/utils/format";

interface GatewayProofInfo {
  actorDisplay: string;
  campaignTitle: string;
  channelOrCategory: string;
  amount: number;
  recordedAt: string;
}

interface ProofModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  url: string | null;
  secondaryUrl?: string | null;
  referenceCode?: string;
  hash?: string;
  gatewayInfo?: GatewayProofInfo | null;
}

export function ProofModal({
  open,
  onClose,
  title,
  url,
  secondaryUrl,
  referenceCode,
  hash,
  gatewayInfo,
}: ProofModalProps) {
  if (!open || (!url && !gatewayInfo)) return null;

  const isPdf = url ? url.toLowerCase().endsWith(".pdf") : false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            {referenceCode && (
              <p className="mt-0.5 font-mono text-xs text-slate-500">
                Ref: {referenceCode}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Tutup modal bukti"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto bg-slate-50 p-5">
          {url ? (
            <>
              {isPdf ? (
                <iframe
                  src={url}
                  title={title}
                  className="h-[55vh] w-full rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <img
                  src={url}
                  alt={title}
                  className="mx-auto max-h-[55vh] rounded-xl border border-slate-200 bg-white object-contain shadow-xs"
                />
              )}

              {secondaryUrl && (
                <div className="mt-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Lampiran Dokumentasi Tambahan
                  </p>
                  <img
                    src={secondaryUrl}
                    alt="Dokumentasi Penyaluran"
                    className="mx-auto max-h-[45vh] rounded-xl border border-slate-200 bg-white object-contain"
                  />
                </div>
              )}
            </>
          ) : (
            gatewayInfo && (
              <div className="mx-auto max-w-xl rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Sertifikat Settlement Otomatis Payment Gateway
                    </p>
                    <h4 className="text-base font-extrabold text-slate-900">
                      Terverifikasi Mesin-ke-Mesin (HMAC-SHA512)
                    </h4>
                  </div>
                </div>

                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-slate-500">Kode Referensi</dt>
                    <dd className="font-mono font-bold text-teal-800">
                      {referenceCode}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Nominal Masuk</dt>
                    <dd className="tabular-nums font-extrabold text-emerald-700">
                      {formatRupiah(gatewayInfo.amount)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Donatur (Publik)</dt>
                    <dd className="font-semibold text-slate-900">
                      {gatewayInfo.actorDisplay}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Waktu Settlement</dt>
                    <dd className="font-medium text-slate-800">
                      {formatDateTimeId(gatewayInfo.recordedAt)}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-slate-500">Program Tujuan</dt>
                    <dd className="font-semibold text-slate-900">
                      {gatewayInfo.campaignTitle}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-slate-500">Mekanisme Verifikasi</dt>
                    <dd className="text-xs leading-relaxed text-slate-600">
                      Transaksi diterima langsung melalui{" "}
                      <strong>{gatewayInfo.channelOrCategory}</strong>,
                      divalidasi tanda tangan kriptografi{" "}
                      <code className="font-mono font-bold">HMAC-SHA512</code> +
                      cek 2 arah ke server Midtrans, lalu dikunci pada rantai
                      hash Buku Kas Publik tanpa campur tangan admin.
                    </dd>
                  </div>
                </dl>
              </div>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3.5 text-xs">
          <div className="flex items-center gap-1.5 text-emerald-700">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span className="max-w-xs truncate font-mono sm:max-w-md">
              {hash ? `SHA-256: ${hash}` : "Dokumen tersimpan aman & tervalidasi"}
            </span>
          </div>
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
            >
              Buka Asli <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            referenceCode && (
              <Link
                href={`/cek-donasi?code=${encodeURIComponent(referenceCode)}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 font-semibold text-white hover:bg-teal-800"
              >
                Buka Kuitansi Ber-QR <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )
          )}
        </div>
      </div>
    </div>
  );
}
