"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Building2,
  CheckCircle2,
  XCircle,
  Eye,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Phone,
} from "lucide-react";
import type { SessionUser } from "@/types";
import { formatDateTimeId } from "@/lib/utils/format";
import { ProofModal } from "@/components/public/ProofModal";

interface RegistrationItem {
  id: string;
  registrationCode: string;
  ukmName: string;
  shortName: string;
  facultyOrLevel: string;
  officialEmail: string;
  socialMedia: string | null;
  secretariatAddress: string;
  chairName: string;
  chairNim: string;
  chairEmail: string;
  chairPhone: string;
  chairKtmUrl: string;
  treasurerName: string;
  treasurerNim: string;
  treasurerEmail: string;
  treasurerPhone: string;
  treasurerKtmUrl: string;
  skDocumentUrl: string;
  mandateLetterUrl: string | null;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  bankBookUrl: string;
  status: string;
  rejectionReason: string | null;
  createdAt: string;
}

interface OrgItem {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  facultyOrLevel: string;
  officialEmail: string;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  chairName: string;
  treasurerName: string;
  isVerified: boolean;
  campaignCount: number;
  userCount: number;
}

interface ApprovedCredentials {
  organizationName: string;
  chair: {
    name: string;
    email: string;
    tempPassword: string;
    totpSecret: string;
    qrDataUrl: string;
    role: string;
  };
  treasurer: {
    name: string;
    email: string;
    tempPassword: string;
    totpSecret: string;
    qrDataUrl: string;
    role: string;
  };
}

export function UkmVerificationPanel({
  currentUser,
}: {
  currentUser: SessionUser;
}) {
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [organizations, setOrganizations] = useState<OrgItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [approvedCreds, setApprovedCreds] =
    useState<ApprovedCredentials | null>(null);
  const [docView, setDocView] = useState<{
    title: string;
    url: string;
    refCode: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ukm-registrations", {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setRegistrations(json.registrations || []);
        setOrganizations(json.organizations || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser.role === "SUPER_ADMIN") {
      loadData();
    } else {
      setLoading(false);
    }
  }, [currentUser.role, loadData]);

  if (currentUser.role !== "SUPER_ADMIN") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Hanya <strong>Super Admin Kemahasiswaan</strong> yang berwenang memeriksa
        dokumen SK/KTM privat dan menyetujui pendaftaran UKM baru.
      </div>
    );
  }

  async function handleReview(
    reg: RegistrationItem,
    action: "APPROVE" | "REJECT"
  ) {
    setMsg(null);
    setApprovedCreds(null);
    let reason = "";
    if (action === "REJECT") {
      reason =
        window.prompt(
          `Masukkan alasan penolakan pendaftaran ${reg.ukmName} (min. 5 karakter):`
        ) || "";
      if (reason.trim().length < 5) return;
    }

    const res = await fetch(`/api/admin/ukm-registrations/${reg.id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: json.error || "Gagal memproses pendaftaran." });
      return;
    }

    if (action === "APPROVE") {
      setApprovedCreds({
        organizationName: json.organization.name,
        chair: json.credentials.chair,
        treasurer: json.credentials.treasurer,
      });
      setMsg({
        type: "ok",
        text: `${json.organization.name} disetujui! Akun Ketua & Bendahara terisolasi beserta QR 2FA berhasil dibuat.`,
      });
    } else {
      setMsg({
        type: "ok",
        text: `Pengajuan ${reg.ukmName} ditolak dan tercatat pada Audit Log.`,
      });
    }
    await loadData();
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div
          className={`flex items-center gap-2 rounded-2xl border p-4 text-sm font-medium ${
            msg.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {msg.type === "ok" ? (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Kredensial & QR 2FA Terpisah setelah UKM disetujui */}
      {approvedCreds && (
        <div className="rounded-2xl border-2 border-blue-500 bg-blue-50/60 p-6">
          <h3 className="text-base font-extrabold text-blue-950">
            Kredensial &amp; QR 2FA Terpisah — {approvedCreds.organizationName}
          </h3>
          <p className="mt-1 text-xs text-blue-900">
            Serahkan kredensial di bawah secara <strong>terpisah</strong> kepada
            Pemeriksa dan Pencatat Dana UKM. Kata sandi &amp; QR ini hanya
            tampil satu kali ini.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {[approvedCreds.chair, approvedCreds.treasurer].map((c) => (
              <div
                key={c.email}
                className="rounded-xl border border-blue-200 bg-white p-4 text-xs"
              >
                <p className="font-extrabold text-blue-700">{c.role}</p>
                <p className="mt-1 font-bold text-slate-900">{c.name}</p>
                <p className="mt-1 font-mono text-slate-700">
                  Email: <strong>{c.email}</strong>
                </p>
                <p className="font-mono text-slate-700">
                  Password Sementara: <strong>{c.tempPassword}</strong>
                </p>
                <p className="font-mono text-[11px] text-slate-500">
                  2FA Secret: {c.totpSecret}
                </p>
                <img
                  src={c.qrDataUrl}
                  alt={`QR 2FA ${c.name}`}
                  className="mx-auto mt-3 h-36 w-36 rounded-lg border border-slate-200 p-1"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Antrean Pendaftaran UKM Baru */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">
          Antrean Verifikasi Pendaftaran UKM Baru
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Periksa kesesuaian nama pada SK Kepengurusan / Surat Mandat, KTM kedua
          pengurus penanggung jawab, dan Buku Tabungan. Disarankan konfirmasi
          via WhatsApp sebelum menyetujui.
        </p>

        {loading ? (
          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Memuat pengajuan UKM...
          </div>
        ) : registrations.length === 0 ? (
          <p className="mt-6 text-center text-xs text-slate-500">
            Belum ada pengajuan pendaftaran UKM.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {registrations.map((reg) => (
              <div
                key={reg.id}
                className="rounded-2xl border border-slate-200 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-700">
                        {reg.registrationCode}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        {reg.facultyOrLevel}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-extrabold text-slate-900">
                      {reg.ukmName} ({reg.shortName})
                    </h3>
                    <p className="text-xs text-slate-500">
                      {reg.officialEmail} &middot; {reg.socialMedia || "-"} &middot;{" "}
                      {reg.secretariatAddress} &middot; Diajukan{" "}
                      {formatDateTimeId(reg.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      reg.status === "APPROVED"
                        ? "bg-emerald-50 text-emerald-700"
                        : reg.status === "REJECTED"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {reg.status}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-xs md:grid-cols-3">
                  <div>
                    <p className="font-bold text-blue-700">
                      Pemeriksa / Penyetuju
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {reg.chairName} (NIM {reg.chairNim})
                    </p>
                    <p className="font-mono text-slate-600">{reg.chairEmail}</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-slate-600">
                      <Phone className="h-3 w-3" /> {reg.chairPhone}
                    </p>
                  </div>
                  <div>
                    <p className="font-bold text-amber-800">
                      Pencatat Dana
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {reg.treasurerName} (NIM {reg.treasurerNim})
                    </p>
                    <p className="font-mono text-slate-600">
                      {reg.treasurerEmail}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-slate-600">
                      <Phone className="h-3 w-3" /> {reg.treasurerPhone}
                    </p>
                  </div>
                  <div>
                    <p className="font-bold text-slate-800">
                      Rekening Resmi UKM
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {reg.bankName}
                    </p>
                    <p className="font-mono font-bold text-blue-700">
                      {reg.bankAccount}
                    </p>
                    <p className="text-slate-600">a.n. {reg.bankHolder}</p>
                  </div>
                </div>

                {/* Tombol Cek Berkas Privat + Approve/Reject */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: "Cek SK Kampus", url: reg.skDocumentUrl },
                      { label: "Cek KTM Pemeriksa", url: reg.chairKtmUrl },
                      { label: "Cek KTM Pencatat", url: reg.treasurerKtmUrl },
                      { label: "Cek Buku Tabungan", url: reg.bankBookUrl },
                      ...(reg.mandateLetterUrl
                        ? [
                            {
                              label: "Surat Mandat",
                              url: reg.mandateLetterUrl,
                            },
                          ]
                        : []),
                    ].map((doc) => (
                      <button
                        key={doc.label}
                        type="button"
                        onClick={() =>
                          setDocView({
                            title: `${doc.label} — ${reg.ukmName}`,
                            url: doc.url,
                            refCode: reg.registrationCode,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5 text-blue-600" />{" "}
                        {doc.label}
                      </button>
                    ))}
                  </div>

                  {reg.status === "PENDING_REVIEW" && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleReview(reg, "APPROVE")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Setujui &amp; Buat
                        Akun Pengelola
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReview(reg, "REJECT")}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-4 w-4" /> Tolak
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Daftar UKM Terverifikasi Aktif */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">
            UKM Terverifikasi Aktif ({organizations.length})
          </h2>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {organizations.map((org) => (
            <div
              key={org.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900">{org.shortName}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <ShieldCheck className="h-3 w-3" /> Terverifikasi Resmi
                </span>
              </div>
              <p className="mt-1 text-slate-600">{org.name}</p>
              <p className="mt-2 font-mono text-[11px] text-blue-700">
                {org.bankName} &middot; {org.bankAccount}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Pemeriksa: {org.chairName} &middot; Pencatat: {org.treasurerName}
              </p>
              <p className="mt-2 border-t border-slate-200 pt-2 font-semibold text-slate-700">
                {org.campaignCount} program &middot; {org.userCount} akun
                pengelola
              </p>
            </div>
          ))}
        </div>
      </div>

      <ProofModal
        open={Boolean(docView)}
        onClose={() => setDocView(null)}
        title={docView?.title ?? "Berkas Privat"}
        url={docView?.url ?? null}
        referenceCode={docView?.refCode}
      />
    </div>
  );
}
