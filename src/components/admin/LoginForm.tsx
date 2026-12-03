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
    label: "Super Admin Kemahasiswaan (Global + Verifikasi UKM)",
    email: "admin@kampus.ac.id",
    pass: "SuperAdmin#2026",
  },
  {
    label: "BEM Universitas — Bendahara (Maker)",
    email: "bendahara@kampus.ac.id",
    pass: "Bendahara#2026",
  },
  {
    label: "BEM Universitas — Ketua / Auditor (Checker)",
    email: "auditor@kampus.ac.id",
    pass: "Auditor#2026",
  },
  {
    label: "UKM KSR PMI — Bendahara (Maker)",
    email: "bendahara.ksr@kampus.ac.id",
    pass: "KsrBendahara#2026",
  },
  {
    label: "UKM KSR PMI — Ketua (Checker)",
    email: "ketua.ksr@kampus.ac.id",
    pass: "KsrKetua#2026",
  },
  {
    label: "UKM Penalaran & Riset — Ketua (Checker)",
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
    <div className="min-h-screen bg-slate-950 px-4 py-12 text-slate-100">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-teal-300"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Portal Publik
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* Form Login Utama */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl sm:p-8 lg:col-span-7"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-white">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-white">
                  Login Panel Pengelola
                </h1>
                <p className="text-xs text-slate-400">
                  Dilindungi Password Scrypt + Wajib 2FA TOTP (RFC 6238)
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Email Pengelola
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password pengelola"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3.5 text-sm text-white focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Kode 2FA Authenticator (6 Digit)
                </label>
                <div className="relative mt-1.5">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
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
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3.5 font-mono text-base tracking-[0.35em] text-teal-300 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-teal-500 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Masuk dengan Verifikasi 2FA
            </button>
          </form>

          {/* Helper Demo Lokal (otomatis mati di produksi) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-teal-400">
              Akun Uji Coba (Mode Lokal)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Pilih peran untuk menguji pemisahan tugas{" "}
              <strong className="text-slate-200">Maker-Checker</strong>. Panel
              bantuan 2FA ini otomatis dinonaktifkan di lingkungan produksi.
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
                      ? "border-teal-500 bg-teal-950/50"
                      : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                  }`}
                >
                  <div className="font-bold text-white">{acc.label}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                    {acc.email} &middot; {acc.pass}
                  </div>
                </button>
              ))}
            </div>

            {demo2fa && (
              <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950 p-4 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  QR Google Authenticator / Authy ({demo2fa.role})
                </p>
                <img
                  src={demo2fa.qrDataUrl}
                  alt="QR 2FA TOTP"
                  className="mx-auto mt-2.5 h-36 w-36 rounded-lg bg-white p-1.5"
                />
                <div className="mt-3 flex items-center justify-center gap-2">
                  <span className="text-xs text-slate-400">Kode TOTP Live:</span>
                  <button
                    type="button"
                    onClick={() => setTotpCode(demo2fa.currentCode)}
                    className="rounded-lg bg-teal-600/20 px-2.5 py-1 font-mono text-sm font-bold tracking-widest text-teal-300 hover:bg-teal-600/30"
                    title="Klik untuk salin ke kolom 2FA"
                  >
                    {demo2fa.currentCode}
                  </button>
                  <button
                    type="button"
                    onClick={() => loadDemo2fa(email)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                    title="Segarkan kode TOTP"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1 text-[10px] text-slate-500">
                  Klik kode di atas untuk mengisi otomatis, atau pindai QR di
                  aplikasi Authenticator Anda.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
