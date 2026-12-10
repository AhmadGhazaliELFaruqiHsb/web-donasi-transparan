import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/security/upload";
import { formatDateTimeId, formatRupiah } from "@/lib/utils/format";

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Menghasilkan Slip Bukti Settlement Digital otomatis setiap kali Payment Gateway
 * (QRIS / Virtual Account / e-Wallet) berhasil diverifikasi HMAC-SHA512 + Server-to-Server.
 */
export async function saveGatewaySettlementSlip(params: {
  referenceCode: string;
  gatewayOrderId: string;
  transactionId: string;
  paymentMethod: string;
  donorDisplayName: string;
  campaignTitle: string;
  amount: number;
  settledAt: Date;
  verificationMode: string;
}): Promise<{ filename: string; url: string }> {
  const filename = `${crypto.randomUUID()}.svg`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="470" viewBox="0 0 760 470">
  <rect width="760" height="470" rx="16" fill="#f8fafc"/>
  <rect x="24" y="24" width="712" height="422" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
  <rect x="24" y="24" width="712" height="76" rx="12" fill="#0f766e"/>
  <text x="52" y="58" fill="#ffffff" font-family="Segoe UI, Arial, sans-serif" font-size="19" font-weight="700">SLIP BUKTI SETTLEMENT OTOMATIS — PAYMENT GATEWAY</text>
  <text x="52" y="82" fill="#ccfbf1" font-family="Segoe UI, Arial, sans-serif" font-size="12">Verifikasi Mesin-ke-Mesin (HMAC-SHA512 + Server-to-Server) · Nol Campur Tangan Admin</text>

  <text x="52" y="136" fill="#0f172a" font-family="Segoe UI, Arial, sans-serif" font-size="17" font-weight="700">${escapeXml(params.campaignTitle.slice(0, 68))}</text>
  <text x="52" y="164" fill="#475569" font-family="Segoe UI, Arial, sans-serif" font-size="13">Kode Referensi: ${escapeXml(params.referenceCode)}   |   Waktu Settlement: ${escapeXml(formatDateTimeId(params.settledAt))}</text>
  <line x1="52" y1="184" x2="708" y2="184" stroke="#e2e8f0" stroke-width="1.5"/>

  <text x="52" y="218" fill="#334155" font-family="Segoe UI, Arial, sans-serif" font-size="14">Donatur (Publik): ${escapeXml(params.donorDisplayName)}</text>
  <text x="52" y="244" fill="#334155" font-family="Segoe UI, Arial, sans-serif" font-size="14">Metode Pembayaran: ${escapeXml(params.paymentMethod)} (Payment Gateway PCI-DSS)</text>
  <text x="52" y="270" fill="#334155" font-family="Segoe UI, Arial, sans-serif" font-size="13">Gateway Order ID: ${escapeXml(params.gatewayOrderId)}  ·  Tx ID: ${escapeXml(params.transactionId)}</text>

  <text x="52" y="316" fill="#0f766e" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700">Nominal Diterima: ${escapeXml(formatRupiah(params.amount))}</text>

  <rect x="52" y="346" width="380" height="64" rx="8" fill="#ecfdf5" stroke="#10b981"/>
  <text x="70" y="373" fill="#065f46" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700">STATUS: SETTLEMENT TERVERIFIKASI OTOMATIS</text>
  <text x="70" y="394" fill="#047857" font-family="Segoe UI, Arial, sans-serif" font-size="11">Mode: ${escapeXml(params.verificationMode)} · Tercatat pada Buku Kas SHA-256</text>
  <text x="462" y="384" fill="#64748b" font-family="Segoe UI, Arial, sans-serif" font-size="11">Dokumen Otomatis Sistem</text>
</svg>`;

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, filename), svg, "utf8");

  return {
    filename,
    url: `/api/files/${filename}`,
  };
}
