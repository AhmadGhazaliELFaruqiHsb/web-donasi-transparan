import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireRole } from "@/lib/security/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireRole(["AUDITOR", "SUPER_ADMIN", "TREASURER"]);
    const where =
      user.role === "SUPER_ADMIN"
        ? {}
        : { actor: { organizationId: user.organizationId ?? "__NONE__" } };

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { id: "desc" },
      take: 100,
    });
    return NextResponse.json({
      logs: logs.map((l) => ({
        id: l.id,
        actorName: l.actorName,
        actorRole: l.actorRole,
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId,
        ipAddress: l.ipAddress,
        metadataJson: l.metadataJson,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    const code =
      err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: "Akses ditolak." }, { status: code });
  }
}
