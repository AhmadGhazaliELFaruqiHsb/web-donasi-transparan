import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/db/prisma";
import { decryptField } from "@/lib/security/crypto";
import { buildOtpAuthUri, generateTotpCode } from "@/lib/security/totp";

export const dynamic = "force-dynamic";

/**
 * Helper khusus mode pengembangan lokal agar penguji dapat memindai QR Google Authenticator
 * atau melihat kode TOTP live untuk akun demo. Dinonaktifkan otomatis pada NODE_ENV=production.
 */
export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Endpoint demo 2FA dinonaktifkan di lingkungan produksi." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const email = (searchParams.get("email") || "").trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: "Email wajib diisi." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }

  const secret = decryptField(user.mfaSecretEnc);
  const otpAuthUri = buildOtpAuthUri(user.email, secret);
  const qrDataUrl = await QRCode.toDataURL(otpAuthUri, { width: 180, margin: 1 });
  const currentCode = generateTotpCode(secret);

  return NextResponse.json({
    email: user.email,
    role: user.role,
    qrDataUrl,
    currentCode,
    secondsRemaining: 30 - (Math.floor(Date.now() / 1000) % 30),
  });
}
