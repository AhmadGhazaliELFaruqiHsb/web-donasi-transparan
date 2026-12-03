"use client";

import { X, ExternalLink, ShieldCheck } from "lucide-react";

interface ProofModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  url: string | null;
  secondaryUrl?: string | null;
  referenceCode?: string;
  hash?: string;
}

export function ProofModal({
  open,
  onClose,
  title,
  url,
  secondaryUrl,
  referenceCode,
  hash,
}: ProofModalProps) {
  if (!open || !url) return null;

  const isPdf = url.toLowerCase().endsWith(".pdf");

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
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3.5 text-xs">
          <div className="flex items-center gap-1.5 text-emerald-700">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span className="font-mono truncate max-w-xs sm:max-w-md">
              {hash ? `SHA-256: ${hash}` : "Dokumen tersimpan aman & tervalidasi"}
            </span>
          </div>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
          >
            Buka Asli <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
