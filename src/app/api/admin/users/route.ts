import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/db/prisma";
import { requireRole, writeAuditLog } from "@/lib/security/auth";
import { encryptField, hashPassword } from "@/lib/security/crypto";
import { buildOtpAuthUri, generateTotpSecret } from "@/lib/security/totp";
import {
  adminUserCreateSchema,
  adminUserToggleSchema,
} from "@/lib/validators/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireRole(["SUPER_ADMIN"]);
    const [users, organizations] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          email: true,
          nim: true,
          role: true,
          organizationId: true,
          organization: { select: { name: true, shortName: true } },
          mfaEnabled: true,
          isActive: true,
          createdAt: true,
          _count: { select: { sessions: true } },
        },
      }),
      prisma.organization.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, shortName: true },
      }),
    ]);

    return NextResponse.json({
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        nim: u.nim,
        role: u.role,
        organizationId: u.organizationId,
        organizationShortName: u.organization?.shortName ?? "Global Kampus",
        mfaEnabled: u.mfaEnabled,
        isActive: u.isActive,
        activeSessions: u._count.sessions,
        createdAt: u.createdAt.toISOString(),
      })),
      organizations,
    });
  } catch (err) {
    const code =
      err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json(
      { error: "Hanya Super Admin yang dapat mengelola akun pengelola." },
      { status: code }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireRole(["SUPER_ADMIN"]);
    const body = await request.json();
    const parsed = adminUserCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data akun tidak valid." },
        { status: 400 }
      );
    }

    if (parsed.data.role !== "SUPER_ADMIN" && !parsed.data.organizationId) {
      return NextResponse.json(
        {
          error:
            "Akun Bendahara dan Ketua/Auditor wajib terikat pada 1 UKM tertentu.",
        },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email pengelola sudah terdaftar." },
        { status: 409 }
      );
    }

    const totpSecret = generateTotpSecret();
    const created = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        nim: parsed.data.nim || null,
        passwordHash: hashPassword(parsed.data.password),
        role: parsed.data.role,
        organizationId:
          parsed.data.role === "SUPER_ADMIN"
            ? null
            : parsed.data.organizationId || null,
        mfaEnabled: true,
        mfaSecretEnc: encryptField(totpSecret),
        isActive: true,
      },
    });

    const otpAuthUri = buildOtpAuthUri(created.email, totpSecret);
    const qrDataUrl = await QRCode.toDataURL(otpAuthUri, {
      width: 200,
      margin: 1,
    });

    await writeAuditLog({
      actor,
      action: "CREATE_ADMIN_USER",
      entityType: "USER",
      entityId: created.email,
      metadata: {
        role: created.role,
        organizationId: created.organizationId,
      },
    });

    return NextResponse.json(
      {
        user: {
          id: created.id,
          name: created.name,
          email: created.email,
          role: created.role,
        },
        onboarding2fa: {
          secret: totpSecret,
          qrDataUrl,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const code =
      err instanceof Error && err.message === "UNAUTHORIZED"
        ? 401
        : err instanceof Error && err.message === "FORBIDDEN"
          ? 403
          : 400;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal membuat akun." },
      { status: code }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const actor = await requireRole(["SUPER_ADMIN"]);
    const body = await request.json();
    const parsed = adminUserToggleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid." }, { status: 400 });
    }

    if (parsed.data.userId === actor.id && !parsed.data.isActive) {
      return NextResponse.json(
        { error: "Anda tidak dapat menonaktifkan akun Anda sendiri." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: parsed.data.userId },
        data: { isActive: parsed.data.isActive },
      });

      if (!parsed.data.isActive) {
        await tx.session.deleteMany({ where: { userId: u.id } });
      }
      return u;
    });

    await writeAuditLog({
      actor,
      action: parsed.data.isActive
        ? "ACTIVATE_ADMIN_USER"
        : "DEACTIVATE_ADMIN_USER_AND_REVOKE_SESSIONS",
      entityType: "USER",
      entityId: updated.email,
    });

    return NextResponse.json({ ok: true, isActive: updated.isActive });
  } catch (err) {
    const code =
      err instanceof Error && err.message === "UNAUTHORIZED"
        ? 401
        : err instanceof Error && err.message === "FORBIDDEN"
          ? 403
          : 400;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal mengubah status akun." },
      { status: code }
    );
  }
}
