import { Suspense } from "react";
import { DonationLookup } from "@/components/public/DonationLookup";

export default function CekDonasiPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="no-print mx-auto mb-8 max-w-2xl text-center">
        <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          Pelacakan Donasi
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
          Cek Status &amp; Kuitansi Donasi Anda
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
          Masukkan kode donasi untuk memastikan sumbangan Anda sudah diterima,
          tercatat dalam laporan keuangan terbuka, dan unduh tanda terima
          resmi ber-QR.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Memuat pencarian donasi...
          </div>
        }
      >
        <DonationLookup />
      </Suspense>
    </div>
  );
}
