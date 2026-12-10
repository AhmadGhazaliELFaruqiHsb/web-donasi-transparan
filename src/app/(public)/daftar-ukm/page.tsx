import { UkmRegistrationForm } from "@/components/public/UkmRegistrationForm";

export default function DaftarUkmPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          Kolaborasi Organisasi Mahasiswa
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
          Daftarkan UKM / Organisasi Anda
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
          Setiap organisasi mahasiswa yang terverifikasi dokumen resminya akan
          mendapatkan halaman penggalangan dana dan laporan kas tersendiri.
          Pengelolaan dijalankan bersama oleh{" "}
          <strong className="text-slate-800">Ketua Organisasi</strong> dan{" "}
          <strong className="text-slate-800">Bendahara</strong> agar saling
          mengawasi dan menjaga kepercayaan donatur.
        </p>
      </div>

      <UkmRegistrationForm />
    </div>
  );
}
