import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { ensureBootstrapped } from "@/lib/db/bootstrap";
import { prisma } from "@/lib/db/prisma";
import { decryptField } from "@/lib/security/crypto";
import { buildOtpAuthUri, generateTotpCode } from "@/lib/security/totp";

export const dynamic = "force-dynamic";

/**
 * Helper 2FA khusus mode demo (dev lokal atau saat ALLOW_DEMO_2FA_HELPER=true).
 * Hapus ALLOW_DEMO_2FA_HELPER saat beralih ke dana riil produksi!
 */
export async function GET(request: NextRequest) {
  const allowDemo =
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_DEMO_2FA_HELPER === "true";

  if (!allowDemo) {
    return NextResponse.json(
      { error: "Endpoint demo 2FA dinonaktifkan di lingkungan produksi." },
      { status: 403 }
    );
  }

  await ensureBootstrapped();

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
