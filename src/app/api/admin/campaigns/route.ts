import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getPublicCampaignSummaries } from "@/lib/db/ledger";
import { assertOrgAccess, requireRole, writeAuditLog } from "@/lib/security/auth";
import { slugify } from "@/lib/utils/format";
import {
  campaignCreateSchema,
  campaignStatusUpdateSchema,
} from "@/lib/validators/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireRole(["TREASURER", "AUDITOR", "SUPER_ADMIN"]);
    const campaigns = await getPublicCampaignSummaries(
      user.role === "SUPER_ADMIN"
        ? undefined
        : { organizationId: user.organizationId ?? "__NONE__" }
    );
    return NextResponse.json({ campaigns });
  } catch (err) {
    const code =
      err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: "Akses ditolak." }, { status: code });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole(["SUPER_ADMIN", "TREASURER"]);
    const body = await request.json();
    const parsed = campaignCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data program tidak valid." },
        { status: 400 }
      );
    }

    // Pengelola UKM selalu terkunci pada organizationId miliknya sendiri
    const targetOrgId =
      user.role === "SUPER_ADMIN"
        ? parsed.data.organizationId || null
        : user.organizationId;

    if (!targetOrgId) {
      return NextResponse.json(
        { error: "UKM pemilik program wajib dipilih." },
        { status: 400 }
      );
    }

    // Aturan: 1 UKM hanya menjalankan 1 program donasi AKTIF pada satu waktu
    const activeCount = await prisma.campaign.count({
      where: { organizationId: targetOrgId, status: "ACTIVE" },
    });
    if (activeCount >= 1) {
      return NextResponse.json(
        {
          error:
            "UKM Anda sudah memiliki 1 program donasi berstatus ACTIVE. Selesaikan (COMPLETED) program yang berjalan terlebih dahulu sebelum membuka program baru.",
        },
        { status: 409 }
      );
    }

    const baseSlug = slugify(parsed.data.title);
    const existing = await prisma.campaign.findUnique({
      where: { slug: baseSlug },
    });
    const slug = existing
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const campaign = await prisma.campaign.create({
      data: {
        organizationId: targetOrgId,
        slug,
        title: parsed.data.title,
        category: parsed.data.category,
        location: parsed.data.location,
        summary: parsed.data.summary,
        description: parsed.data.description,
        targetAmount: BigInt(parsed.data.targetAmount),
        status: "ACTIVE",
      },
    });

    await writeAuditLog({
      actor: user,
      action: "CREATE_CAMPAIGN",
      entityType: "CAMPAIGN",
      entityId: campaign.slug,
      metadata: {
        organizationId: targetOrgId,
        targetAmount: parsed.data.targetAmount,
      },
    });

    return NextResponse.json(
      {
        campaign: {
          id: campaign.id,
          slug: campaign.slug,
          title: campaign.title,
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
      { error: err instanceof Error ? err.message : "Gagal membuat program." },
      { status: code }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireRole(["SUPER_ADMIN", "TREASURER", "AUDITOR"]);
    const body = await request.json();
    const parsed = campaignStatusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data perubahan status program tidak valid." },
        { status: 400 }
      );
    }

    const existing = await prisma.campaign.findUnique({
      where: { id: parsed.data.campaignId },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Program tidak ditemukan." },
        { status: 404 }
      );
    }

    await assertOrgAccess(
      user,
      existing.organizationId,
      "CAMPAIGN",
      existing.slug
    );

    const updated = await prisma.campaign.update({
      where: { id: existing.id },
      data: { status: parsed.data.status },
    });

    await writeAuditLog({
      actor: user,
      action: "UPDATE_CAMPAIGN_STATUS",
      entityType: "CAMPAIGN",
      entityId: updated.slug,
      metadata: {
        organizationId: updated.organizationId,
        status: updated.status,
      },
    });

    return NextResponse.json({
      ok: true,
      campaign: { id: updated.id, status: updated.status },
    });
  } catch (err) {
    if (err instanceof Error && err.message === "CROSS_UKM_FORBIDDEN") {
      return NextResponse.json(
        {
          error:
            "Akses ditolak: Anda tidak dapat mengubah status program milik UKM lain.",
        },
        { status: 403 }
      );
    }
    const code =
      err instanceof Error && err.message === "UNAUTHORIZED"
        ? 401
        : err instanceof Error && err.message === "FORBIDDEN"
          ? 403
          : 400;
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal memperbarui status program.",
      },
      { status: code }
    );
  }
}
