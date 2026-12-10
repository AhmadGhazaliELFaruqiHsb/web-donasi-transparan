"use client";

import { useState, useEffect } from "react";
import { Building2, Save, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import type { SessionUser } from "@/types";
import type { OrgSettings } from "@/lib/db/settings";

export function OrgSettingsPanel({ currentUser }: { currentUser: SessionUser }) {
  const [form, setForm] = useState<OrgSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/settings", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          setForm(json.settings);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading || !form) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        Memuat pengaturan organisasi...
      </div>
    );
  }

  const readOnly = currentUser.role !== "SUPER_ADMIN";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form || readOnly) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan pengaturan.");
      setForm(json.settings);
      setMsg({
        type: "ok",
        text: "Pengaturan organisasi tersimpan dan langsung diperbarui pada Footer, Form Donasi, halaman Tentang, serta Kop & Tanda Tangan LPJ Resmi!",
      });
    } catch (err) {
      setMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal menyimpan.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Building2 className="h-5 w-5 text-blue-600" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Pengaturan Identitas Organisasi, Rekening &amp; Penandatangan LPJ
            </h2>
            <p className="text-xs text-slate-500">
              Perubahan langsung tampil di portal publik dan dokumen LPJ Resmi
              tanpa perlu ubah kode.
            </p>
          </div>
        </div>
        {readOnly && (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Mode Baca (Khusus Super Admin)
          </span>
        )}
      </div>

      <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700">
            Nama Organisasi / Platform Kampus
          </label>
          <input
            disabled={readOnly}
            required
            value={form.orgName}
            onChange={(e) => setForm({ ...form, orgName: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 disabled:bg-slate-50"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700">
            Subjudul / Tagline Platform
          </label>
          <input
            disabled={readOnly}
            required
            value={form.orgSubtitle}
            onChange={(e) => setForm({ ...form, orgSubtitle: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Nama Bank Resmi Organisasi
          </label>
          <input
            disabled={readOnly}
            required
            value={form.bankName}
            onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Nomor Rekening Resmi
          </label>
          <input
            disabled={readOnly}
            required
            value={form.bankAccount}
            onChange={(e) => setForm({ ...form, bankAccount: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono disabled:bg-slate-50"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700">
            Atas Nama Rekening (Wajib Rekening Lembaga/Organisasi)
          </label>
          <input
            disabled={readOnly}
            required
            value={form.bankHolder}
            onChange={(e) => setForm({ ...form, bankHolder: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Nama Penandatangan LPJ — Bendahara
          </label>
          <input
            disabled={readOnly}
            required
            value={form.treasurerSignerName}
            onChange={(e) =>
              setForm({ ...form, treasurerSignerName: e.target.value })
            }
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Jabatan Bendahara di LPJ
          </label>
          <input
            disabled={readOnly}
            required
            value={form.treasurerSignerTitle}
            onChange={(e) =>
              setForm({ ...form, treasurerSignerTitle: e.target.value })
            }
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Nama Penandatangan LPJ — Auditor / Ketua
          </label>
          <input
            disabled={readOnly}
            required
            value={form.auditorSignerName}
            onChange={(e) =>
              setForm({ ...form, auditorSignerName: e.target.value })
            }
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Jabatan Auditor / Ketua di LPJ
          </label>
          <input
            disabled={readOnly}
            required
            value={form.auditorSignerTitle}
            onChange={(e) =>
              setForm({ ...form, auditorSignerTitle: e.target.value })
            }
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Email Resmi Transparansi / Pengaduan
          </label>
          <input
            disabled={readOnly}
            type="email"
            required
            value={form.contactEmail}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Alamat Sekretariat Kampus
          </label>
          <input
            disabled={readOnly}
            required
            value={form.contactAddress}
            onChange={(e) =>
              setForm({ ...form, contactAddress: e.target.value })
            }
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 disabled:bg-slate-50"
          />
        </div>
      </div>

      {msg && (
        <div
          className={`mt-5 flex items-center gap-2 rounded-xl p-3 text-xs font-medium ${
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

      {!readOnly && (
        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Simpan Pengaturan Organisasi
          </button>
        </div>
      )}
    </form>
  );
}
