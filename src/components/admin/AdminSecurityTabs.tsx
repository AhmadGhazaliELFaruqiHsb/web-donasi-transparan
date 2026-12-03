"use client";

import { useState, useEffect, useCallback } from "react";
import {
  UserPlus,
  ShieldCheck,
  Power,
  Scale,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { PublicCampaignSummary, SessionUser } from "@/types";
import { formatDateTimeId, formatRupiah } from "@/lib/utils/format";

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  nim: string | null;
  role: string;
  organizationId: string | null;
  organizationShortName: string;
  mfaEnabled: boolean;
  isActive: boolean;
  activeSessions: number;
  createdAt: string;
}

interface OrgOption {
  id: string;
  name: string;
  shortName: string;
}

export function AdminUsersPanel({ currentUser }: { currentUser: SessionUser }) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [organizations, setOrganizations] = useState<OrgOption[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>("TREASURER");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [onboarding, setOnboarding] = useState<{
    email: string;
    role: string;
    secret: string;
    qrDataUrl: string;
  } | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setUsers(json.users || []);
        setOrganizations(json.organizations || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser.role === "SUPER_ADMIN") {
      loadUsers();
    } else {
      setLoading(false);
    }
  }, [currentUser.role, loadUsers]);

  if (currentUser.role !== "SUPER_ADMIN") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Hanya <strong>Super Admin</strong> yang memiliki izin menambah atau
        menonaktifkan akun pengelola dan membuat kunci 2FA baru.
      </div>
    );
  }

  async function handleCreateUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    setOnboarding(null);
    setSubmitting(true);
    try {
      const form = new FormData(e.currentTarget);
      const role = String(form.get("role") || "TREASURER");
      const orgId = String(form.get("organizationId") || "");
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(form.get("name") || ""),
          email: String(form.get("email") || ""),
          nim: String(form.get("nim") || ""),
          password: String(form.get("password") || ""),
          role,
          organizationId: role === "SUPER_ADMIN" ? null : orgId || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal membuat akun.");

      e.currentTarget.reset();
      setOnboarding({
        email: json.user.email,
        role: json.user.role,
        secret: json.onboarding2fa.secret,
        qrDataUrl: json.onboarding2fa.qrDataUrl,
      });
      setMsg({
        type: "ok",
        text: `Akun ${json.user.email} (${json.user.role}) berhasil dibuat dengan 2FA wajib aktif.`,
      });
      await loadUsers();
    } catch (err) {
      setMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal membuat akun.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(userId: string, nextActive: boolean) {
    setMsg(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, isActive: nextActive }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal mengubah status." });
      return;
    }
    setMsg({
      type: "ok",
      text: nextActive
        ? "Akun diaktifkan kembali."
        : "Akun dinonaktifkan dan seluruh sesi login aktifnya langsung dicabut (instant revocation).",
    });
    await loadUsers();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-teal-700" />
          <h2 className="text-base font-bold text-slate-900">
            Tambah Pengelola Baru (+ QR 2FA)
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Password wajib min. 10 karakter (huruf besar, angka, simbol). Sistem
          otomatis menghasilkan kunci TOTP 2FA unik untuk dipindai di Google
          Authenticator.
        </p>

        <form onSubmit={handleCreateUser} className="mt-4 space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Nama Lengkap &amp; Jabatan
            </label>
            <input
              name="name"
              required
              placeholder="Contoh: Nabila Putri (Bendahara 2)"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Email Organisasi / Kampus
            </label>
            <input
              name="email"
              type="email"
              required
              placeholder="bendahara2@kampus.ac.id"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Password Kuat (Min. 10 karakter)
            </label>
            <input
              name="password"
              type="password"
              required
              minLength={10}
              placeholder="Contoh: KampusAman#2026"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              NIM Pengurus (Opsional untuk Super Admin)
            </label>
            <input
              name="nim"
              placeholder="Contoh: 23011055"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Peran RBAC
            </label>
            <select
              name="role"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
            >
              <option value="TREASURER">TREASURER (Bendahara UKM / Maker)</option>
              <option value="AUDITOR">AUDITOR (Ketua UKM / Checker)</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN (Global Kampus)</option>
            </select>
          </div>
          {selectedRole !== "SUPER_ADMIN" && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Terikat pada UKM / Organisasi *
              </label>
              <select
                name="organizationId"
                required
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
              >
                <option value="">-- Pilih UKM --</option>
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.shortName} ({org.name})
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Buat Akun &amp; Generate QR 2FA
          </button>
        </form>

        {msg && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-xs font-medium ${
              msg.type === "ok"
                ? "bg-emerald-50 text-emerald-800"
                : "bg-rose-50 text-rose-800"
            }`}
          >
            {msg.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{msg.text}</span>
          </div>
        )}

        {onboarding && (
          <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-4 text-center">
            <p className="text-xs font-bold text-teal-900">
              QR Onboarding 2FA untuk {onboarding.email}
            </p>
            <img
              src={onboarding.qrDataUrl}
              alt="QR 2FA Pengelola Baru"
              className="mx-auto mt-2.5 h-40 w-40 rounded-lg bg-white p-1.5 shadow-xs"
            />
            <p className="mt-2 font-mono text-xs font-bold text-slate-800">
              Secret: {onboarding.secret}
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              Minta pengelola baru memindai QR ini sekarang. Kunci tidak
              ditampilkan ulang setelah halaman ditutup.
            </p>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
        <h2 className="text-base font-bold text-slate-900">
          Daftar Akun Pengelola Aktif
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Menonaktifkan akun saat pergantian kepengurusan langsung memutus
          seluruh sesi aktif akun tersebut.
        </p>

        {loading ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Memuat daftar akun...
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {u.name}
                    </span>
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                      {u.organizationShortName}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                      {u.role}
                    </span>
                    {u.mfaEnabled && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        <ShieldCheck className="h-3 w-3" /> 2FA
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">
                    {u.email} &middot; {u.activeSessions} sesi aktif &middot;
                    dibuat {formatDateTimeId(u.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      u.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {u.isActive ? "Aktif" : "Nonaktif"}
                  </span>
                  {u.id !== currentUser.id && (
                    <button
                      type="button"
                      onClick={() => handleToggle(u.id, !u.isActive)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                        u.isActive
                          ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function LedgerAdjustmentPanel({
  currentUser,
  campaigns,
  onSuccess,
}: {
  currentUser: SessionUser;
  campaigns: PublicCampaignSummary[];
  onSuccess: () => Promise<void>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  if (!["AUDITOR", "SUPER_ADMIN"].includes(currentUser.role)) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Hanya <strong>Auditor / Ketua</strong> atau <strong>Super Admin</strong>{" "}
        yang dapat mencatat entri koreksi resmi pada Buku Kas Publik.
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    setSubmitting(true);
    try {
      const form = new FormData(e.currentTarget);
      const res = await fetch("/api/admin/ledger/adjustment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: String(form.get("campaignId") || ""),
          amount: Number(form.get("amount") || 0),
          reason: String(form.get("reason") || ""),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mencatat koreksi.");
      e.currentTarget.reset();
      setMsg({
        type: "ok",
        text: `Koreksi ${json.referenceCode} tercatat di Buku Kas Publik (Entri #${json.ledgerSeqId}) tanpa menghapus riwayat lama.`,
      });
      await onSuccess();
    } catch (err) {
      setMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal mencatat koreksi.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex items-center gap-2">
        <Scale className="h-5 w-5 text-teal-700" />
        <h2 className="text-base font-bold text-slate-900">
          Koreksi Buku Kas Resmi (Append-Only)
        </h2>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        Demi menjaga integritas audit, transaksi yang sudah masuk Buku Kas tidak
        dapat dihapus. Gunakan formulir ini untuk mencatat entri penyesuaian
        (positif atau negatif) yang tampil terbuka ke publik dan terikat rantai
        hash SHA-256.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-sm">
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Program Terkait
          </label>
          <select
            name="campaignId"
            required
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
          >
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} (Saldo: {formatRupiah(c.availableBalance)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Nominal Penyesuaian (IDR — gunakan tanda minus &ldquo;-&rdquo; untuk pengurangan)
          </label>
          <input
            name="amount"
            type="number"
            required
            placeholder="Contoh: -50000 atau 50000"
            className="tabular-nums mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-bold"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Alasan &amp; Dasar Audit Koreksi (Tampil Publik)
          </label>
          <textarea
            name="reason"
            rows={3}
            required
            minLength={12}
            placeholder="Contoh: Pengembalian biaya admin bank rekening BSI sesuai mutasi koran bulan November 2026."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>

        {msg && (
          <div
            className={`rounded-xl p-3 text-xs font-medium ${
              msg.type === "ok"
                ? "bg-emerald-50 text-emerald-800"
                : "bg-rose-50 text-rose-800"
            }`}
          >
            {msg.text}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {submitting
            ? "Mencatat ke Buku Kas..."
            : "Catat Koreksi Append-Only ke Buku Kas Publik"}
        </button>
      </form>
    </div>
  );
}
