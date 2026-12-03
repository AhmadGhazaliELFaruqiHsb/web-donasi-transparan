import { Suspense } from "react";
import { DonationLookup } from "@/components/public/DonationLookup";

export default function CekDonasiPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="no-print mx-auto mb-8 max-w-2xl text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Pelacakan Transparan
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
          Cek Status &amp; Kuitansi Digital Donasi
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Pastikan donasi Anda telah terverifikasi, masuk ke rantai hash Buku
          Kas Publik, dan unduh kuitansi digital ber-QR verifikasi.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="text-center text-sm text-slate-500">
            Memuat pelacak donasi...
          </div>
        }
      >
        <DonationLookup />
      </Suspense>
    </div>
  );
}
