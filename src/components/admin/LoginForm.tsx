"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  KeyRound,
  AlertCircle,
  Loader2,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "Super Admin Kemahasiswaan (Pengawas & Verifikasi UKM)",
    email: "admin@kampus.ac.id",
    pass: "SuperAdmin#2026",
  },
  {
    label: "BEM Universitas — Pencatat Dana (Bendahara)",
    email: "bendahara@kampus.ac.id",
    pass: "Bendahara#2026",
  },
  {
    label: "BEM Universitas — Pemeriksa / Penyetuju (Ketua)",
    email: "auditor@kampus.ac.id",
    pass: "Auditor#2026",
  },
  {
    label: "UKM KSR PMI — Pencatat Dana (Bendahara)",
    email: "bendahara.ksr@kampus.ac.id",
    pass: "KsrBendahara#2026",
  },
  {
    label: "UKM KSR PMI — Pemeriksa / Penyetuju (Ketua)",
    email: "ketua.ksr@kampus.ac.id",
    pass: "KsrKetua#2026",
  },
  {
    label: "UKM Penalaran & Riset — Pemeriksa / Penyetuju",
    email: "ketua.riset@kampus.ac.id",
    pass: "RisetKetua#2026",
  },
];

interface Demo2faInfo {
  email: string;
  role: string;
  qrDataUrl: string;
  currentCode: string;
  secondsRemaining: number;
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("bendahara@kampus.ac.id");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demo2fa, setDemo2fa] = useState<Demo2faInfo | null>(null);

  const loadDemo2fa = useCallback(async (targetEmail: string) => {
    try {
      const res = await fetch(
        `/api/admin/auth/2fa-demo?email=${encodeURIComponent(targetEmail)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as Demo2faInfo;
        setDemo2fa(json);
      } else {
        setDemo2fa(null);
      }
    } catch {
      setDemo2fa(null);
    }
  }, []);

  useEffect(() => {
    if (email.includes("@")) {
      loadDemo2fa(email);
    }
  }, [email, loadDemo2fa]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, totpCode }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Login gagal.");
      }
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login gagal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] px-4 py-12 text-slate-900">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda Publik
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* Form Login Utama */}
          <form
            onSubmit={handleSubmit}
            className="oc-card p-6 sm:p-8 lg:col-span-7"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">
                  Masuk Panel Pengelola
                </h1>
                <p className="text-xs text-slate-500">
                  Dilindungi kata sandi &amp; kode keamanan 2FA Authenticator
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Email Pengelola
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi pengelola"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Kode 2FA Authenticator (6 Digit)
                </label>
                <div className="relative mt-1.5">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={totpCode}
                    onChange={(e) =>
                      setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="000000"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 font-mono text-base font-bold tracking-[0.35em] text-blue-700 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Masuk ke Panel Pengelola
            </button>
          </form>

          {/* Helper Demo (otomatis mati jika ALLOW_DEMO_2FA_HELPER dihapus) */}
          <div className="oc-card p-6 lg:col-span-5">
            <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700">
              Mode Demo Uji Coba
            </span>
            <h2 className="mt-2 text-sm font-bold text-slate-900">
              Pilih Akun Demo
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Pilih salah satu akun untuk mencoba pembagian tugas{" "}
              <strong className="text-slate-700">
                Pencatat Dana, Pemeriksa / Penyetuju, dan Super Admin
              </strong>
              . Panel bantuan ini otomatis hilang bila mode demo dimatikan.
            </p>

            <div className="mt-4 space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                    loadDemo2fa(acc.email);
                  }}
                  className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                    email === acc.email
                      ? "border-blue-500 bg-blue-50/70"
                      : "border-slate-200 bg-[#F7F8FA] hover:border-slate-300"
                  }`}
                >
                  <div className="font-bold text-slate-900">{acc.label}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                    {acc.email} &middot; {acc.pass}
                  </div>
                </button>
              ))}
            </div>

            {demo2fa && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  QR Google Authenticator ({demo2fa.role})
                </p>
                <img
                  src={demo2fa.qrDataUrl}
                  alt="QR 2FA TOTP"
                  className="mx-auto mt-2.5 h-36 w-36 rounded-lg border border-slate-200 bg-white p-1.5"
                />
                <div className="mt-3 flex items-center justify-center gap-2">
                  <span className="text-xs text-slate-600">Kode 2FA Live:</span>
                  <button
                    type="button"
                    onClick={() => setTotpCode(demo2fa.currentCode)}
                    className="rounded-lg bg-blue-600 px-3 py-1 font-mono text-sm font-bold tracking-widest text-white hover:bg-blue-700"
                    title="Klik untuk isi otomatis ke kolom 2FA"
                  >
                    {demo2fa.currentCode}
                  </button>
                  <button
                    type="button"
                    onClick={() => loadDemo2fa(email)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
                    title="Segarkan kode 2FA"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1.5 text-[10px] text-slate-500">
                  Klik kode biru di atas untuk mengisi otomatis, atau pindai QR
                  memakai aplikasi Authenticator di HP.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
