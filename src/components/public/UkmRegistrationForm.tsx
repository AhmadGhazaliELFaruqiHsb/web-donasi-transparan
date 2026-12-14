"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  ShieldCheck,
  UserCheck,
  Landmark,
  FileCheck2,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

export function UkmRegistrationForm() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    registrationCode: string;
    ukmName: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const form = new FormData(e.currentTarget);
      const res = await fetch("/api/public/ukm-registrations", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal mengirim pendaftaran UKM.");
      }
      setResult(json.registration);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Pendaftaran UKM Berhasil Dikirim!
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Berkas validasi untuk <strong>{result.ukmName}</strong> telah
              disimpan secara privat (hanya dapat diakses Super Admin
              Kemahasiswaan).
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <p className="text-xs text-slate-500">Kode Registrasi UKM Anda</p>
          <p className="mt-1 font-mono text-lg font-extrabold text-blue-700">
            {result.registrationCode}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Pengelola platform akan memeriksa surat pengesahan organisasi, kartu
            identitas kedua pengurus penanggung jawab, serta buku tabungan
            rekening resmi UKM. Setelah disetujui, akses panel untuk{" "}
            <strong>Pemeriksa / Penyetuju</strong> dan{" "}
            <strong>Pencatat Dana</strong> akan dikirimkan secara terpisah.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            Kembali ke Beranda
          </Link>
          <button
            type="button"
            onClick={() => setResult(null)}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Daftarkan UKM Lain
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-4xl space-y-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
    >
      {/* Anti-bot Honeypot */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="ukm_website_hp">Website</label>
        <input
          id="ukm_website_hp"
          name="websiteUrl"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {/* Bagian 1: Identitas UKM */}
      <section>
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Building2 className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">
            1. Identitas Resmi UKM / Organisasi Kampus
          </h2>
        </div>
        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Nama Resmi UKM / Ormawa *
            </label>
            <input
              name="ukmName"
              required
              placeholder="Contoh: UKM Korps Sukarela PMI Kampus"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Nama Singkat / Label Tampilan *
            </label>
            <input
              name="shortName"
              required
              placeholder="Contoh: UKM KSR PMI"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Tingkat / Naungan Fakultas *
            </label>
            <input
              name="facultyOrLevel"
              required
              placeholder="Contoh: UKM Tingkat Universitas / Himpunan Fak. Teknik"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Email Resmi UKM *
            </label>
            <input
              name="officialEmail"
              type="email"
              required
              placeholder="ksr@kampus.ac.id"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Akun Media Sosial Resmi (Instagram / Web)
            </label>
            <input
              name="socialMedia"
              placeholder="@ukm.resmi.kampus"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Alamat Sekretariat di Kampus *
            </label>
            <input
              name="secretariatAddress"
              required
              placeholder="Gedung PKM Lt. 1 Ruang 108"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2"
            />
          </div>
        </div>
      </section>

      {/* Bagian 2: Bukti Legalitas SK */}
      <section>
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <FileCheck2 className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">
            2. Dokumen Legalitas Kepengurusan (Disimpan Privat)
          </h2>
        </div>
        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              SK Kepengurusan Aktif dari Kampus (PDF/JPG/PNG, maks. 5 MB) *
            </label>
            <input
              name="skDocument"
              type="file"
              required
              accept="application/pdf,image/jpeg,image/png,image/webp"
              className="mt-1 block w-full rounded-xl border border-slate-300 p-2 text-xs"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Wajib memuat nama pengurus periode aktif (atau lengkapi Surat Mandat
              jika didelegasikan ke PJ kegiatan).
            </p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Surat Pengantar / Mandat UKM (Opsional, PDF/JPG/PNG)
            </label>
            <input
              name="mandateLetter"
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              className="mt-1 block w-full rounded-xl border border-slate-300 p-2 text-xs"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Mempercepat verifikasi atau penunjukan PJ/Sekretaris kegiatan.
            </p>
          </div>
        </div>
      </section>

      {/* Bagian 3: Validasi 2 Pengurus Terpisah */}
      <section>
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <UserCheck className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">
            3. Identitas Pemeriksa &amp; Pencatat Dana — Wajib 2 Orang Berbeda
          </h2>
        </div>
        <p className="mt-2 rounded-xl bg-blue-50 p-3 text-xs text-blue-900">
          Dapat diisi oleh Ketua/Bendahara UKM maupun Sekretaris/PJ Keuangan
          yang diberi mandat kegiatan. Untuk pengawasan bersama, NIM, email,
          dan nomor WhatsApp kedua orang tersebut wajib berbeda. Foto kartu
          identitas disimpan privat dan tidak pernah tampil ke publik.
        </p>

        <div className="mt-4 grid gap-6 md:grid-cols-2">
          {/* Pemeriksa / Penyetuju */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-blue-800">
              A. Akun Pemeriksa / Penyetuju (Ketua / Koordinator)
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Nama Lengkap Pemeriksa / Penyetuju *
              </label>
              <input
                name="chairName"
                required
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                NIM Pemeriksa / Penyetuju *
              </label>
              <input
                name="chairNim"
                required
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Email Login Pemeriksa / Penyetuju *
              </label>
              <input
                name="chairEmail"
                type="email"
                required
                placeholder="pemeriksa.ukm@kampus.ac.id"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                No. WhatsApp Pemeriksa (untuk konfirmasi) *
              </label>
              <input
                name="chairPhone"
                required
                placeholder="0812xxxxxxxx"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Upload Foto KTM Pemeriksa (Privat, JPG/PNG/PDF) *
              </label>
              <input
                name="chairKtm"
                type="file"
                required
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="mt-1 block w-full rounded-xl border border-slate-300 bg-white p-2 text-xs"
              />
            </div>
          </div>

          {/* Pencatat Dana */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
              B. Akun Pencatat Dana (Bendahara / PJ Keuangan)
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Nama Lengkap Pencatat Dana *
              </label>
              <input
                name="treasurerName"
                required
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                NIM Pencatat Dana *
              </label>
              <input
                name="treasurerNim"
                required
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Email Login Pencatat Dana *
              </label>
              <input
                name="treasurerEmail"
                type="email"
                required
                placeholder="pencatat.ukm@kampus.ac.id"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                No. WhatsApp Pencatat Dana *
              </label>
              <input
                name="treasurerPhone"
                required
                placeholder="0813xxxxxxxx"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Upload Foto KTM Pencatat Dana (Privat, JPG/PNG/PDF) *
              </label>
              <input
                name="treasurerKtm"
                type="file"
                required
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="mt-1 block w-full rounded-xl border border-slate-300 bg-white p-2 text-xs"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Bagian 4: Rekening Resmi UKM */}
      <section>
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Landmark className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">
            4. Validasi Rekening Resmi UKM
          </h2>
        </div>
        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Nama Bank *
            </label>
            <input
              name="bankName"
              required
              placeholder="Contoh: Bank Syariah Indonesia (BSI)"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Nomor Rekening Resmi UKM *
            </label>
            <input
              name="bankAccount"
              required
              placeholder="Contoh: 7788-9900-11"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Atas Nama Rekening *
            </label>
            <input
              name="bankHolder"
              required
              placeholder="Contoh: UKM Mapala Rimba Kampus"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Foto Halaman Depan Buku Tabungan / Header e-Statement *
            </label>
            <input
              name="bankBook"
              type="file"
              required
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="mt-1 block w-full rounded-xl border border-slate-300 p-2 text-xs"
            />
          </div>
        </div>
      </section>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row">
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Seluruh dokumen SK, KTM, &amp; rekening disimpan privat dan dienkripsi.
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60 sm:w-auto"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Kirim Pengajuan Verifikasi UKM
        </button>
      </div>
    </form>
  );
}
