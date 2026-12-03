"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  LogOut,
  CheckCircle2,
  XCircle,
  Eye,
  PlusCircle,
  Wallet,
  ClipboardList,
  Banknote,
  AlertCircle,
  Loader2,
  ExternalLink,
  Users,
  Scale,
  Building2,
  BadgeCheck,
} from "lucide-react";
import type {
  PublicCampaignSummary,
  PublicOrganizationInfo,
  SessionUser,
} from "@/types";
import {
  channelLabel,
  formatDateTimeId,
  formatRupiah,
  statusLabel,
} from "@/lib/utils/format";
import { ProofModal } from "@/components/public/ProofModal";
import { AdminUsersPanel, LedgerAdjustmentPanel } from "./AdminSecurityTabs";
import { OrgSettingsPanel } from "./OrgSettingsPanel";
import { UkmVerificationPanel } from "./UkmVerificationPanel";

interface AdminDonation {
  id: string;
  campaignId: string;
  campaignTitle: string;
  referenceCode: string;
  donorDisplayName: string;
  amount: number;
  channel: string;
  paymentMethod: string;
  proofUrl: string | null;
  status: string;
  rejectionReason: string | null;
  createdBy: { id: string; name: string; role: string } | null;
  verifiedBy: { id: string; name: string; role: string } | null;
  approvedBy: { id: string; name: string; role: string } | null;
  createdAt: string;
}

interface AdminDisbursement {
  id: string;
  campaignId: string;
  campaignTitle: string;
  referenceCode: string;
  category: string;
  recipientName: string;
  description: string;
  amount: number;
  receiptUrl: string | null;
  docPhotoUrl: string | null;
  status: string;
  rejectionReason: string | null;
  createdBy: { id: string; name: string; role: string };
  approvedBy: { id: string; name: string; role: string } | null;
  createdAt: string;
}

interface AuditLogItem {
  id: number;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  ipAddress: string | null;
  metadataJson: string | null;
  createdAt: string;
}

type TabKey =
  | "donations"
  | "disbursements"
  | "offline"
  | "campaigns"
  | "adjustment"
  | "ukm"
  | "users"
  | "settings"
  | "audit";

export function AdminDashboard({
  user,
  initialCampaigns,
  organizations,
}: {
  user: SessionUser;
  initialCampaigns: PublicCampaignSummary[];
  organizations: PublicOrganizationInfo[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("donations");
  const [campaigns, setCampaigns] =
    useState<PublicCampaignSummary[]>(initialCampaigns);
  const [donations, setDonations] = useState<AdminDonation[]>([]);
  const [disbursements, setDisbursements] = useState<AdminDisbursement[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [proofView, setProofView] = useState<{
    title: string;
    url: string;
    secondaryUrl?: string | null;
    refCode: string;
  } | null>(null);

  // Form states
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [donRes, disRes, logRes, campRes] = await Promise.all([
        fetch("/api/admin/donations", { cache: "no-store" }),
        fetch("/api/admin/disbursements", { cache: "no-store" }),
        fetch("/api/admin/audit-logs", { cache: "no-store" }),
        fetch("/api/admin/campaigns", { cache: "no-store" }),
      ]);
      if (donRes.ok) {
        const j = await donRes.json();
        setDonations(j.donations || []);
      }
      if (disRes.ok) {
        const j = await disRes.json();
        setDisbursements(j.disbursements || []);
      }
      if (logRes.ok) {
        const j = await logRes.json();
        setAuditLogs(j.logs || []);
      }
      if (campRes.ok) {
        const j = await campRes.json();
        setCampaigns(j.campaigns || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  async function handleDonationAction(
    id: string,
    action: "VERIFY_STAGE_1" | "APPROVE" | "REJECT"
  ) {
    setFeedback(null);
    let reason = "";
    if (action === "REJECT") {
      reason = window.prompt("Masukkan alasan penolakan (min. 5 karakter):") || "";
      if (reason.trim().length < 5) return;
    }

    const res = await fetch(`/api/admin/donations/${id}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error || "Aksi gagal." });
      return;
    }
    setFeedback({
      type: "ok",
      text:
        action === "APPROVE"
          ? "Donasi disetujui dan resmi dicatat pada Buku Kas Publik berantai hash SHA-256!"
          : action === "VERIFY_STAGE_1"
            ? "Verifikasi Tahap 1 (Bendahara) berhasil. Menunggu persetujuan Auditor/Ketua."
            : "Donasi ditolak dan tercatat pada Audit Log.",
    });
    await loadAll();
  }

  async function handleDisbursementAction(
    id: string,
    action: "APPROVE" | "REJECT"
  ) {
    setFeedback(null);
    let reason = "";
    if (action === "REJECT") {
      reason = window.prompt("Masukkan alasan penolakan penyaluran:") || "";
      if (reason.trim().length < 5) return;
    }
    const res = await fetch(`/api/admin/disbursements/${id}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error || "Aksi penyaluran gagal." });
      return;
    }
    setFeedback({
      type: "ok",
      text:
        action === "APPROVE"
          ? "Penyaluran disetujui Auditor dan otomatis dipublikasikan ke Buku Kas Publik!"
          : "Pengajuan penyaluran ditolak.",
    });
    await loadAll();
  }

  async function handleSubmitOffline(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const form = new FormData(e.currentTarget);
      const res = await fetch("/api/admin/donations", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mencatat donasi offline.");
      e.currentTarget.reset();
      setFeedback({
        type: "ok",
        text: `Donasi offline ${json.donation.referenceCode} tercatat (Tahap 1). Silakan minta Auditor/Ketua menyetujui agar masuk Buku Kas Publik.`,
      });
      setTab("donations");
      await loadAll();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal menyimpan.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitDisbursement(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const form = new FormData(e.currentTarget);
      const res = await fetch("/api/admin/disbursements", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok)
        throw new Error(json.error || "Gagal mengajukan penyaluran dana.");
      e.currentTarget.reset();
      setFeedback({
        type: "ok",
        text: `Pengajuan penyaluran ${json.disbursement.referenceCode} dibuat. Wajib diverifikasi Auditor/Ketua sebelum dipublikasikan.`,
      });
      await loadAll();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal menyimpan.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitCampaign(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const form = new FormData(e.currentTarget);
      const res = await fetch("/api/admin/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: String(form.get("organizationId") || "") || undefined,
          title: String(form.get("title") || ""),
          category: String(form.get("category") || "Sosial & Kesehatan"),
          location: String(form.get("location") || ""),
          summary: String(form.get("summary") || ""),
          description: String(form.get("description") || ""),
          targetAmount: Number(form.get("targetAmount") || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal membuat program.");
      e.currentTarget.reset();
      setFeedback({
        type: "ok",
        text: `Program baru "${json.campaign.title}" berhasil dipublikasikan!`,
      });
      await loadAll();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal menyimpan.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateCampaignStatus(
    campaignId: string,
    status: "ACTIVE" | "PAUSED" | "COMPLETED"
  ) {
    setFeedback(null);
    const res = await fetch("/api/admin/campaigns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignId, status }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({
        type: "err",
        text: json.error || "Gagal mengubah status program.",
      });
      return;
    }
    setFeedback({
      type: "ok",
      text: `Status program berhasil diperbarui menjadi ${status} dan dicatat di Audit Log.`,
    });
    await loadAll();
  }

  const pendingDonationsCount = donations.filter((d) =>
    ["PENDING_VERIFICATION", "VERIFIED_STAGE_1"].includes(d.status)
  ).length;
  const pendingDisbursementsCount = disbursements.filter(
    (d) => d.status === "PENDING_APPROVAL"
  ).length;

  const canMake = user.role === "TREASURER" || user.role === "SUPER_ADMIN";
  const canCheck = user.role === "AUDITOR" || user.role === "SUPER_ADMIN";

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Admin Top Header */}
      <header className="border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-base font-bold">
                Panel Pengelola — Peduli Kampus
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span>{user.name}</span>
                <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
                  {user.organizationShortName
                    ? `Ruang UKM: ${user.organizationShortName}`
                    : "Akses Global Kampus"}
                </span>
                <span className="rounded-full bg-teal-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-teal-300">
                  {user.role}
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] text-emerald-300">
                  2FA Aktif
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href={
                user.organizationId
                  ? `/transparansi/lpj?organizationId=${encodeURIComponent(
                      user.organizationId
                    )}`
                  : "/transparansi/lpj"
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/40 bg-teal-600/20 px-3 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-600/30"
            >
              {user.organizationShortName
                ? `LPJ ${user.organizationShortName} (PDF)`
                : "LPJ Resmi (PDF)"}
            </Link>
            <Link
              href="/transparansi"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              Portal Publik <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            {
              key: "donations" as TabKey,
              label: `Verifikasi Donasi (${pendingDonationsCount} antre)`,
              icon: CheckCircle2,
            },
            {
              key: "disbursements" as TabKey,
              label: `Penyaluran Dana (${pendingDisbursementsCount} antre)`,
              icon: Wallet,
            },
            {
              key: "offline" as TabKey,
              label: "Catat Donasi Offline",
              icon: Banknote,
            },
            {
              key: "campaigns" as TabKey,
              label: "Program Donasi",
              icon: PlusCircle,
            },
            {
              key: "adjustment" as TabKey,
              label: "Koreksi Buku Kas",
              icon: Scale,
            },
            ...(user.role === "SUPER_ADMIN"
              ? [
                  {
                    key: "ukm" as TabKey,
                    label: "Verifikasi UKM",
                    icon: BadgeCheck,
                  },
                  {
                    key: "users" as TabKey,
                    label: "Kelola Pengelola & 2FA",
                    icon: Users,
                  },
                  {
                    key: "settings" as TabKey,
                    label: "Pengaturan Platform",
                    icon: Building2,
                  },
                ]
              : []),
            {
              key: "audit" as TabKey,
              label: "Audit Log Keamanan",
              icon: ClipboardList,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  tab === item.key
                    ? "bg-teal-700 text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`mt-5 flex items-center gap-2.5 rounded-2xl border p-4 text-sm font-medium ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {feedback.type === "ok" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {loading ? (
          <div className="mt-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" /> Memuat data pengelola...
          </div>
        ) : (
          <div className="mt-6">
            {/* TAB 1: VERIFIKASI DONASI */}
            {tab === "donations" && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="border-b border-slate-200 px-6 py-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Antrean &amp; Riwayat Verifikasi Donasi Masuk
                  </h2>
                  <p className="text-xs text-slate-500">
                    Alur Maker-Checker: Transfer manual dicek Bendahara (Tahap
                    1), lalu disetujui Auditor/Ketua (Tahap 2) agar tercatat ke
                    Buku Kas Publik.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Kode &amp; Waktu</th>
                        <th className="px-4 py-3">Donatur &amp; Program</th>
                        <th className="px-4 py-3">Jalur</th>
                        <th className="px-4 py-3 text-right">Nominal</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Bukti</th>
                        <th className="px-4 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {donations.map((d) => {
                        const isSelfMaker =
                          d.createdBy?.id === user.id ||
                          d.verifiedBy?.id === user.id;
                        return (
                          <tr key={d.id} className="hover:bg-slate-50">
                            <td className="whitespace-nowrap px-4 py-3">
                              <div className="font-mono text-xs font-bold text-slate-800">
                                {d.referenceCode}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {formatDateTimeId(d.createdAt)}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-900">
                                {d.donorDisplayName}
                              </div>
                              <div className="text-xs text-slate-500">
                                {d.campaignTitle}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-700">
                              {channelLabel(d.channel)}
                            </td>
                            <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right font-bold text-slate-900">
                              {formatRupiah(d.amount)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  d.status === "APPROVED"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : d.status === "REJECTED"
                                      ? "bg-rose-50 text-rose-700"
                                      : "bg-amber-50 text-amber-800"
                                }`}
                              >
                                {statusLabel(d.status)}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              {d.proofUrl ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProofView({
                                      title: `Bukti Donasi ${d.donorDisplayName}`,
                                      url: d.proofUrl!,
                                      refCode: d.referenceCode,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                                >
                                  <Eye className="h-3.5 w-3.5" /> Lihat
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right">
                              <div className="flex justify-end gap-1.5">
                                {d.status === "PENDING_VERIFICATION" && canMake && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDonationAction(
                                        d.id,
                                        "VERIFY_STAGE_1"
                                      )
                                    }
                                    className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                                  >
                                    Cek Tahap 1
                                  </button>
                                )}
                                {d.status === "VERIFIED_STAGE_1" && canCheck && (
                                  <button
                                    type="button"
                                    disabled={isSelfMaker}
                                    title={
                                      isSelfMaker
                                        ? "Maker tidak boleh menyetujui transaksi sendiri"
                                        : "Setujui ke Buku Kas Publik"
                                    }
                                    onClick={() =>
                                      handleDonationAction(d.id, "APPROVE")
                                    }
                                    className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    {isSelfMaker
                                      ? "Tunggu Auditor Lain"
                                      : "Setujui ke Buku Kas"}
                                  </button>
                                )}
                                {["PENDING_VERIFICATION", "VERIFIED_STAGE_1"].includes(
                                  d.status
                                ) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDonationAction(d.id, "REJECT")
                                    }
                                    className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                  >
                                    Tolak
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: PENYALURAN DANA */}
            {tab === "disbursements" && (
              <div className="grid gap-6 lg:grid-cols-12">
                {canMake && (
                  <form
                    onSubmit={handleSubmitDisbursement}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5"
                  >
                    <h2 className="text-base font-bold text-slate-900">
                      Ajukan Penyaluran Dana Baru (Maker)
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Wajib melampirkan bukti nota/kwitansi atau bukti transfer.
                      Pengajuan akan diverifikasi Auditor sebelum masuk Buku
                      Kas.
                    </p>

                    <div className="mt-4 space-y-3.5 text-sm">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Program Sumber Dana
                        </label>
                        <select
                          name="campaignId"
                          required
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          {campaigns.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.title} (Sisa: {formatRupiah(c.availableBalance)})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Kategori Penyaluran
                        </label>
                        <select
                          name="category"
                          required
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          <option value="Beasiswa & UKT">Beasiswa &amp; UKT</option>
                          <option value="Logistik & Bantuan Langsung">
                            Logistik &amp; Bantuan Langsung
                          </option>
                          <option value="Medis & Kesehatan">
                            Medis &amp; Kesehatan
                          </option>
                          <option value="Pendidikan & Fasilitas">
                            Pendidikan &amp; Fasilitas
                          </option>
                          <option value="Operasional Penyaluran">
                            Operasional Penyaluran
                          </option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Penerima / Vendor
                        </label>
                        <input
                          name="recipientName"
                          required
                          placeholder="Contoh: Bagian Keuangan Kampus / Posko Warga"
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Nominal Penyaluran (IDR)
                        </label>
                        <input
                          name="amount"
                          type="number"
                          min={10_000}
                          required
                          placeholder="Contoh: 2500000"
                          className="tabular-nums mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Rincian Penggunaan Dana
                        </label>
                        <textarea
                          name="description"
                          rows={3}
                          required
                          placeholder="Jelaskan secara rinci peruntukan dana agar jelas bagi publik..."
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Bukti Nota / Kwitansi / Transfer (Wajib, JPG/PNG/PDF) *
                        </label>
                        <input
                          name="receipt"
                          type="file"
                          required
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          className="mt-1 block w-full rounded-xl border border-slate-300 p-2 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Foto Dokumentasi Penyaluran (Opsional)
                        </label>
                        <input
                          name="docPhoto"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="mt-1 block w-full rounded-xl border border-slate-300 p-2 text-xs"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                      >
                        {submitting
                          ? "Mengunggah..."
                          : "Kirim ke Antrean Persetujuan Auditor"}
                      </button>
                    </div>
                  </form>
                )}

                <div
                  className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-xs ${
                    canMake ? "lg:col-span-7" : "lg:col-span-12"
                  }`}
                >
                  <h2 className="text-base font-bold text-slate-900">
                    Daftar Pengajuan &amp; Riwayat Penyaluran Dana
                  </h2>
                  <div className="mt-4 space-y-3">
                    {disbursements.map((item) => {
                      const isSelf = item.createdBy.id === user.id;
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-200 p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span className="font-mono text-xs font-bold text-teal-800">
                                {item.referenceCode}
                              </span>
                              <span className="mx-2 text-slate-300">|</span>
                              <span className="text-xs font-semibold text-slate-600">
                                {item.category}
                              </span>
                              <h3 className="mt-1 text-sm font-bold text-slate-900">
                                {item.recipientName}
                              </h3>
                              <p className="text-xs text-slate-500">
                                {item.campaignTitle}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="tabular-nums text-base font-extrabold text-rose-700">
                                {formatRupiah(item.amount)}
                              </p>
                              <span
                                className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  item.status === "APPROVED"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : item.status === "REJECTED"
                                      ? "bg-rose-50 text-rose-700"
                                      : "bg-amber-50 text-amber-800"
                                }`}
                              >
                                {statusLabel(item.status)}
                              </span>
                            </div>
                          </div>

                          <p className="mt-2 text-xs leading-relaxed text-slate-600">
                            {item.description}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                            <span className="text-slate-500">
                              Diajukan oleh:{" "}
                              <strong>{item.createdBy.name}</strong>
                            </span>
                            <div className="flex items-center gap-2">
                              {item.receiptUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProofView({
                                      title: `Bukti Penyaluran — ${item.recipientName}`,
                                      url: item.receiptUrl!,
                                      secondaryUrl: item.docPhotoUrl,
                                      refCode: item.referenceCode,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-200"
                                >
                                  <Eye className="h-3.5 w-3.5" /> Cek Nota
                                </button>
                              )}

                              {item.status === "PENDING_APPROVAL" && canCheck && (
                                <>
                                  <button
                                    type="button"
                                    disabled={isSelf}
                                    onClick={() =>
                                      handleDisbursementAction(
                                        item.id,
                                        "APPROVE"
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    {isSelf
                                      ? "Menunggu Auditor Lain"
                                      : "Setujui & Publikasikan"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDisbursementAction(
                                        item.id,
                                        "REJECT"
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-100"
                                  >
                                    <XCircle className="h-3.5 w-3.5" /> Tolak
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: INPUT DONASI OFFLINE / TUNAI */}
            {tab === "offline" && (
              <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">
                  Catat Penerimaan Donasi Offline / Tunai Kampus
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Untuk kotak donasi fisik, penggalangan dana kelas, atau acara
                  amal. Wajib lampirkan berita acara / foto perhitungan dan akan
                  masuk antrean persetujuan Auditor.
                </p>

                {!canMake ? (
                  <p className="mt-4 rounded-xl bg-amber-50 p-4 text-xs font-medium text-amber-800">
                    Akun Anda berperan sebagai <strong>{user.role}</strong>.
                    Pencatatan donasi offline hanya dilakukan oleh Bendahara
                    atau Super Admin agar pemisahan tugas tetap terjaga.
                  </p>
                ) : (
                  <form
                    onSubmit={handleSubmitOffline}
                    className="mt-5 space-y-4 text-sm"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Program Tujuan
                      </label>
                      <select
                        name="campaignId"
                        required
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                      >
                        {campaigns.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Sumber / Nama Donatur Offline
                      </label>
                      <input
                        name="donorDisplayName"
                        required
                        placeholder="Contoh: Kotak Donasi Gerbang Utama Hari ke-4"
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Nominal Terhitung (IDR)
                      </label>
                      <input
                        name="amount"
                        type="number"
                        min={1000}
                        required
                        placeholder="Contoh: 1250000"
                        className="tabular-nums mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Keterangan / Saksi Perhitungan
                      </label>
                      <textarea
                        name="message"
                        rows={2}
                        placeholder="Contoh: Dihitung oleh 2 saksi panitia dan disetor ke rekening BSI BEM."
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Unggah Berita Acara / Bukti Setor (Wajib, JPG/PNG/PDF) *
                      </label>
                      <input
                        name="proof"
                        type="file"
                        required
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        className="mt-1 block w-full rounded-xl border border-slate-300 p-2 text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                    >
                      {submitting
                        ? "Menyimpan..."
                        : "Catat & Kirim untuk Persetujuan Auditor"}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* TAB 4: PROGRAM DONASI */}
            {tab === "campaigns" && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Kelola Status Program Donasi
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Program berstatus <strong>PAUSED</strong> atau{" "}
                    <strong>COMPLETED</strong> tidak menerima donasi baru namun
                    tetap tampil di Buku Kas &amp; LPJ Publik.
                  </p>
                  <div className="mt-4 space-y-3">
                    {campaigns.map((c) => (
                      <div
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-900">{c.title}</p>
                          <p className="mt-0.5 text-slate-500">
                            Terkumpul {formatRupiah(c.collectedAmount)} / Target{" "}
                            {formatRupiah(c.targetAmount)}
                          </p>
                        </div>
                        <select
                          disabled={!canMake}
                          value={c.status}
                          onChange={(e) =>
                            handleUpdateCampaignStatus(
                              c.id,
                              e.target.value as "ACTIVE" | "PAUSED" | "COMPLETED"
                            )
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-800 disabled:bg-slate-50"
                        >
                          <option value="ACTIVE">ACTIVE (Aktif)</option>
                          <option value="PAUSED">PAUSED (Dijeda)</option>
                          <option value="COMPLETED">COMPLETED (Selesai)</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Buat Program Donasi Baru
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Aturan Multi-UKM: setiap UKM menjalankan maksimal{" "}
                    <strong>1 program berstatus ACTIVE</strong> pada satu waktu
                    dan terisolasi dari UKM lain.
                  </p>
                {!canMake ? (
                  <p className="mt-4 rounded-xl bg-amber-50 p-4 text-xs text-amber-800">
                    Hanya Bendahara UKM atau Super Admin yang dapat membuat
                    program donasi baru.
                  </p>
                ) : (
                  <form
                    onSubmit={handleSubmitCampaign}
                    className="mt-5 space-y-4 text-sm"
                  >
                    {user.role === "SUPER_ADMIN" && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          UKM Pemilik Program *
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
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Judul Program Donasi
                      </label>
                      <input
                        name="title"
                        required
                        minLength={5}
                        placeholder="Contoh: Bantuan Kesehatan Mahasiswa & Warga Kampus"
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Kategori
                        </label>
                        <select
                          name="category"
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                        >
                          <option value="Beasiswa Mahasiswa">
                            Beasiswa Mahasiswa
                          </option>
                          <option value="Bencana Alam">Bencana Alam</option>
                          <option value="Sosial & Kesehatan">
                            Sosial &amp; Kesehatan
                          </option>
                          <option value="Pendidikan">Pendidikan</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Target Dana (IDR)
                        </label>
                        <input
                          name="targetAmount"
                          type="number"
                          min={100_000}
                          required
                          placeholder="15000000"
                          className="tabular-nums mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-bold"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Lokasi Program
                      </label>
                      <input
                        name="location"
                        required
                        placeholder="Contoh: Kampus Utama & Kelurahan Sekitar"
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Ringkasan Singkat
                      </label>
                      <input
                        name="summary"
                        required
                        minLength={15}
                        placeholder="Ringkasan 1-2 kalimat tujuan program..."
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Deskripsi Lengkap &amp; Mekanisme Penyaluran
                      </label>
                      <textarea
                        name="description"
                        rows={4}
                        required
                        minLength={20}
                        placeholder="Jelaskan sasaran penerima, mekanisme verifikasi, dan rencana pelaporan..."
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
                    >
                      Publikasikan Program Donasi
                    </button>
                  </form>
                )}
                </div>
              </div>
            )}

            {/* TAB 5: KOREKSI BUKU KAS APPEND-ONLY */}
            {tab === "adjustment" && (
              <LedgerAdjustmentPanel
                currentUser={user}
                campaigns={campaigns}
                onSuccess={loadAll}
              />
            )}

            {/* TAB 6: VERIFIKASI PENDAFTARAN UKM (KHUSUS SUPER ADMIN) */}
            {tab === "ukm" && <UkmVerificationPanel currentUser={user} />}

            {/* TAB 7: KELOLA PENGELOLA & 2FA */}
            {tab === "users" && <AdminUsersPanel currentUser={user} />}

            {/* TAB 7: PENGATURAN ORGANISASI */}
            {tab === "settings" && <OrgSettingsPanel currentUser={user} />}

            {/* TAB 8: AUDIT LOG */}
            {tab === "audit" && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Audit Log Aktivitas Sistem &amp; Keamanan
                    </h2>
                    <p className="text-xs text-slate-500">
                      Merekam seluruh login, kegagalan 2FA, pemblokiran{" "}
                      <em>self-approval</em>, validasi webhook, dan persetujuan
                      dana.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-100 px-2.5 py-0.5 text-rose-800">
                      ● Gagal / Diblokir / Ditolak
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-emerald-800">
                      ● Berhasil / Disetujui
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-amber-800">
                      ● Verifikasi / Perubahan
                    </span>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Waktu</th>
                        <th className="px-4 py-3">Aktor &amp; Peran</th>
                        <th className="px-4 py-3">Aksi</th>
                        <th className="px-4 py-3">Entitas</th>
                        <th className="px-4 py-3">IP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {auditLogs.map((log) => {
                        const act = log.action.toUpperCase();
                        const isDanger =
                          act.includes("FAILED") ||
                          act.includes("BLOCKED") ||
                          act.includes("REJECT") ||
                          act.includes("INVALID") ||
                          act.includes("ERROR") ||
                          act.includes("DEACTIVATE");
                        const isSuccess =
                          !isDanger &&
                          (act.includes("SUCCESS") ||
                            act.includes("APPROVE") ||
                            act.includes("SETTLE") ||
                            act.includes("ACTIVATE"));
                        const isWarning =
                          !isDanger &&
                          !isSuccess &&
                          (act.includes("VERIFY") ||
                            act.includes("ADJUSTMENT") ||
                            act.includes("UPDATE"));

                        const rowClass = isDanger
                          ? "bg-rose-50/50 hover:bg-rose-50"
                          : "hover:bg-slate-50";
                        const badgeClass = isDanger
                          ? "border-rose-200 bg-rose-100 text-rose-800"
                          : isSuccess
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : isWarning
                              ? "border-amber-200 bg-amber-50 text-amber-800"
                              : "border-slate-200 bg-slate-100 text-slate-700";

                        return (
                          <tr key={log.id} className={rowClass}>
                            <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                              {formatDateTimeId(log.createdAt)}
                            </td>
                            <td className="px-4 py-3">
                              <span className="font-semibold text-slate-900">
                                {log.actorName}
                              </span>{" "}
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                                {log.actorRole}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${badgeClass}`}
                              >
                                {isDanger && (
                                  <AlertCircle className="h-3 w-3 shrink-0" />
                                )}
                                {log.action}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-700">
                              {log.entityType} / {log.entityId}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-500">
                              {log.ipAddress || "-"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <ProofModal
        open={Boolean(proofView)}
        onClose={() => setProofView(null)}
        title={proofView?.title ?? "Bukti Dokumen"}
        url={proofView?.url ?? null}
        secondaryUrl={proofView?.secondaryUrl}
        referenceCode={proofView?.refCode}
      />
    </div>
  );
}
