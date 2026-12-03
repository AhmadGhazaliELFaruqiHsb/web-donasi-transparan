import { UkmRegistrationForm } from "@/components/public/UkmRegistrationForm";

export default function DaftarUkmPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Platform Multi-UKM Terverifikasi
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
          Pendaftaran Resmi UKM / Organisasi Mahasiswa
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Setiap UKM yang lolos verifikasi SK Kampus akan mendapatkan ruang
          kelola terisolasi (1 program donasi aktif per UKM) dengan akun terpisah
          untuk <strong>Ketua (Checker)</strong> dan{" "}
          <strong>Bendahara (Maker)</strong> tanpa dapat mengganggu program UKM
          lainnya.
        </p>
      </div>

      <UkmRegistrationForm />
    </div>
  );
}
