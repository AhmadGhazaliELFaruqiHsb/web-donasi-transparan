"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileText,
  ReceiptText,
  X,
} from "lucide-react";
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
  const [activeUrl, setActiveUrl] = useState<string | null>(url);

  useEffect(() => {
    setActiveUrl(url);
  }, [url, open]);

  if (!open) return null;

  const isPdf = activeUrl?.toLowerCase().endsWith(".pdf");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="min-w-0 pr-4">
            <h3 className="truncate text-sm font-bold text-slate-900">
              {title}
            </h3>
            {referenceCode && (
              <p className="mt-0.5 font-mono text-xs text-slate-500">
                Kode Transaksi: {referenceCode}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {url && secondaryUrl && (
          <div className="flex gap-2 border-b border-slate-100 bg-[#F7F8FA] px-6 py-2.5">
            <button
              type="button"
              onClick={() => setActiveUrl(url)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                activeUrl === url
                  ? "bg-blue-600 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              Nota / Struk Belanja
            </button>
            <button
              type="button"
              onClick={() => setActiveUrl(secondaryUrl)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                activeUrl === secondaryUrl
                  ? "bg-blue-600 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              Dokumentasi Penyaluran
            </button>
          </div>
        )}

        <div className="max-h-[70vh] overflow-auto bg-[#F7F8FA] p-6">
          {!activeUrl ? (
            gatewayInfo ? (
              <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs">
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <ReceiptText className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                        Tanda Terima Donasi Digital
                      </p>
                      <p className="text-sm font-bold text-slate-900">
                        Pembayaran Resmi Terkonfirmasi
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Lunas
                  </span>
                </div>

                <dl className="mt-4 grid gap-3.5 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">Nomor Transaksi</dt>
                    <dd className="mt-0.5 font-mono font-bold text-slate-900">
                      {referenceCode || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Nominal Donasi</dt>
                    <dd className="tabular-nums mt-0.5 text-base font-extrabold text-emerald-700">
                      {formatRupiah(gatewayInfo.amount)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Nama Donatur</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {gatewayInfo.actorDisplay}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Metode Pembayaran</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      {gatewayInfo.channelOrCategory}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Program Tujuan</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      {gatewayInfo.campaignTitle}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Waktu Tercatat</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      {formatDateTimeId(gatewayInfo.recordedAt)}
                    </dd>
                  </div>
                </dl>

                <p className="mt-4 rounded-xl bg-[#F7F8FA] p-3 text-xs leading-relaxed text-slate-600">
                  Pembayaran diterima otomatis melalui sistem pembayaran resmi
                  sehingga tidak memerlukan unggahan struk manual. Dana sudah
                  masuk dan dihitung dalam saldo program.
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                <FileText className="mb-2 h-8 w-8 text-slate-400" />
                Tidak ada lampiran dokumen pada catatan ini.
              </div>
            )
          ) : isPdf ? (
            <div className="space-y-3">
              <iframe
                src={activeUrl}
                className="h-[55vh] w-full rounded-xl border border-slate-200 bg-white"
                title={title}
              />
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Buka Dokumen PDF di Tab Baru
              </a>
            </div>
          ) : (
            <div className="space-y-3 text-center">
              <img
                src={activeUrl}
                alt={title}
                className="mx-auto max-h-[58vh] rounded-xl border border-slate-200 bg-white object-contain shadow-xs"
              />
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Lihat Gambar Ukuran Penuh
              </a>
            </div>
          )}

          {hash && (
            <details className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[11px] text-slate-500">
              <summary className="flex cursor-pointer items-center justify-between font-semibold text-slate-600">
                <span>Info Verifikasi Keaslian Catatan</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </summary>
              <p className="mt-2 break-all font-mono text-[10px] text-slate-500">
                Kode Sidik Catatan: {hash}
              </p>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
