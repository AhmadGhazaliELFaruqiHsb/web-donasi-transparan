import { NextRequest, NextResponse } from "next/server";
import { ensureBootstrapped } from "@/lib/db/bootstrap";
import { prisma } from "@/lib/db/prisma";
import { createSession, getClientIp, writeAuditLog } from "@/lib/security/auth";
import { decryptField, verifyPassword } from "@/lib/security/crypto";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { verifyTotpCode } from "@/lib/security/totp";
import { loginSchema } from "@/lib/validators/schemas";

export async function POST(request: NextRequest) {
  try {
    const ip = await getClientIp();
    const rate = checkRateLimit(`admin-login:${ip}`, 8, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan login. Akun diblokir sementara selama ${rate.retryAfterSeconds} detik.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data login tidak valid." },
        { status: 400 }
      );
    }

    await ensureBootstrapped();
    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
      await writeAuditLog({
        actorName: email,
        actorRole: "UNAUTHENTICATED",
        action: "LOGIN_FAILED_CREDENTIALS",
        entityType: "USER",
        entityId: email,
      });
      return NextResponse.json(
        { error: "Email, password, atau kode 2FA tidak valid." },
        { status: 401 }
      );
    }

    const secret = decryptField(user.mfaSecretEnc);
    if (user.mfaEnabled && !verifyTotpCode(secret, parsed.data.totpCode)) {
      await writeAuditLog({
        actorName: user.name,
        actorRole: user.role,
        action: "LOGIN_FAILED_2FA",
        entityType: "USER",
        entityId: user.id,
      });
      return NextResponse.json(
        { error: "Kode 2FA (TOTP) salah atau sudah kedaluwarsa." },
        { status: 401 }
      );
    }

    await createSession(user.id);
    await writeAuditLog({
      actorName: user.name,
      actorRole: user.role,
      action: "LOGIN_SUCCESS_2FA",
      entityType: "USER",
      entityId: user.id,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        mfaEnabled: user.mfaEnabled,
      },
    });
  } catch (err) {
    console.error("POST /api/admin/auth/login error:", err);
    return NextResponse.json(
      { error: "Gagal memproses login." },
      { status: 500 }
    );
  }
}
