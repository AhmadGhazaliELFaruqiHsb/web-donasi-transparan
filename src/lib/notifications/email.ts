import { decryptField } from "@/lib/security/crypto";
import { getOrgSettings } from "@/lib/db/settings";
import { formatRupiah } from "@/lib/utils/format";

export function isEmailNotifierEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/**
 * Mengirim kuitansi donasi otomatis via Resend API jika RESEND_API_KEY diset.
 * Kontak donatur didekripsi hanya di memori server saat pengiriman dan tidak pernah dilog.
 */
export async function sendDonationReceiptEmail(params: {
  donorContactEnc: string | null;
  donorDisplayName: string;
  referenceCode: string;
  campaignTitle: string;
  amount: number;
  ledgerSeqId: number;
  entryHash: string;
  originUrl?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  if (!params.donorContactEnc) {
    return { sent: false, reason: "no_contact" };
  }

  let contact = "";
  try {
    contact = decryptField(params.donorContactEnc).trim();
  } catch {
    return { sent: false, reason: "decrypt_failed" };
  }

  // Pastikan kontak berupa alamat email valid
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
    return { sent: false, reason: "not_an_email" };
  }

  if (!isEmailNotifierEnabled()) {
    return { sent: false, reason: "email_provider_not_configured" };
  }

  const settings = await getOrgSettings();
  const baseUrl = (
    params.originUrl ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
  const verifyLink = `${baseUrl}/cek-donasi?code=${encodeURIComponent(
    params.referenceCode
  )}`;

  const html = `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0f766e;color:#fff;padding:20px 24px;">
        <h2 style="margin:0;font-size:18px;">Kuitansi Donasi Terverifikasi</h2>
        <p style="margin:4px 0 0;font-size:12px;opacity:0.9;">${settings.orgName}</p>
      </div>
      <div style="padding:24px;color:#0f172a;font-size:14px;line-height:1.6;">
        <p>Terima kasih <strong>${params.donorDisplayName}</strong>, donasi Anda telah resmi tercatat pada <strong>Buku Kas Publik</strong>:</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:13px;">
          <tr><td style="padding:6px 0;color:#64748b;">Kode Referensi</td><td style="text-align:right;font-family:monospace;font-weight:700;">${params.referenceCode}</td></tr>
          <tr><td style="padding:6px 0;color:#64748b;">Program</td><td style="text-align:right;font-weight:600;">${params.campaignTitle}</td></tr>
          <tr><td style="padding:6px 0;color:#64748b;">Nominal</td><td style="text-align:right;font-weight:700;color:#0f766e;">${formatRupiah(params.amount)}</td></tr>
          <tr><td style="padding:6px 0;color:#64748b;">Entri Buku Kas</td><td style="text-align:right;font-family:monospace;">#${params.ledgerSeqId}</td></tr>
        </table>
        <p style="font-size:11px;color:#475569;word-break:break-all;background:#f8fafc;padding:10px;border-radius:8px;">
          <strong>SHA-256 Hash Chain:</strong> ${params.entryHash}
        </p>
        <p style="margin-top:20px;">
          <a href="${verifyLink}" style="display:inline-block;background:#0f766e;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600;font-size:13px;">Buka &amp; Cetak Kuitansi Digital Ber-QR</a>
        </p>
      </div>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [contact],
        subject: `Kuitansi Donasi ${params.referenceCode} — ${settings.orgName}`,
        html,
      }),
    });
    return { sent: res.ok, reason: res.ok ? undefined : `http_${res.status}` };
  } catch {
    return { sent: false, reason: "network_error" };
  }
}
