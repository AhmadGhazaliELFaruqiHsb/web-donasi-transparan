import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/db/prisma";
import { randomTokenHex, sha256Hex } from "@/lib/security/crypto";
import type { SessionUser, UserRole } from "@/types";

export const SESSION_COOKIE_NAME = "pk_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

export async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return hdrs.get("cf-connecting-ip") || hdrs.get("x-real-ip") || "127.0.0.1";
}

export async function createSession(userId: string): Promise<string> {
  const rawToken = randomTokenHex(32);
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const hdrs = await headers();
  const ipAddress = await getClientIp();
  const userAgent = hdrs.get("user-agent")?.slice(0, 250) ?? null;

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      ipAddress,
      userAgent,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: expiresAt,
  });

  return rawToken;
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = sha256Hex(rawToken);
    await prisma.session.deleteMany({ where: { tokenHash } });
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          organization: {
            select: { id: true, name: true, shortName: true, isActive: true },
          },
        },
      },
    },
  });

  if (
    !session ||
    session.expiresAt < new Date() ||
    !session.user.isActive ||
    (session.user.organization && !session.user.organization.isActive)
  ) {
    if (session) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    }
    return null;
  }

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role as UserRole,
    mfaEnabled: session.user.mfaEnabled,
    organizationId: session.user.organizationId,
    organizationName: session.user.organization?.name ?? null,
    organizationShortName: session.user.organization?.shortName ?? null,
  };
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  if (!allowedRoles.includes(user.role)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

/**
 * Multi-UKM Tenant Isolation Guard (Anti-IDOR).
 * Memastikan Ketua/Bendahara hanya bisa mengakses program/transaksi milik UKM-nya sendiri.
 */
export async function assertOrgAccess(
  user: SessionUser,
  targetOrganizationId: string,
  entityType: string,
  entityId: string
): Promise<void> {
  if (user.role === "SUPER_ADMIN") {
    return;
  }
  if (!user.organizationId || user.organizationId !== targetOrganizationId) {
    await writeAuditLog({
      actor: user,
      action: "BLOCKED_CROSS_UKM_ACCESS",
      entityType,
      entityId,
      metadata: {
        userOrgId: user.organizationId,
        targetOrgId: targetOrganizationId,
      },
    });
    throw new Error("CROSS_UKM_FORBIDDEN");
  }
}

export async function writeAuditLog(params: {
  actor?: SessionUser | null;
  actorName?: string;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}) {
  const ipAddress = await getClientIp().catch(() => "system");
  await prisma.auditLog.create({
    data: {
      actorId: params.actor?.id ?? null,
      actorName: params.actor?.name ?? params.actorName ?? "Sistem",
      actorRole: params.actor?.role ?? params.actorRole ?? "SYSTEM",
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      ipAddress,
      metadataJson: params.metadata ? JSON.stringify(params.metadata) : null,
    },
  });
}
