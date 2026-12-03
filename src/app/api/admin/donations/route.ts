import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { assertOrgAccess, requireRole, writeAuditLog } from "@/lib/security/auth";
import { generateReferenceCode } from "@/lib/security/crypto";
import { saveValidatedUpload } from "@/lib/security/upload";
import { offlineDonationSchema } from "@/lib/validators/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireRole(["TREASURER", "AUDITOR", "SUPER_ADMIN"]);
    const where =
      user.role === "SUPER_ADMIN"
        ? {}
        : { campaign: { organizationId: user.organizationId ?? "__NONE__" } };

    const donations = await prisma.donation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        campaign: {
          select: {
            title: true,
            organizationId: true,
            organization: { select: { shortName: true } },
          },
        },
        createdBy: { select: { id: true, name: true, role: true } },
        verifiedBy: { select: { id: true, name: true, role: true } },
        approvedBy: { select: { id: true, name: true, role: true } },
      },
    });

    return NextResponse.json({
      donations: donations.map((d) => ({
        id: d.id,
        campaignId: d.campaignId,
        campaignTitle: d.campaign.title,
        organizationShortName: d.campaign.organization.shortName,
        referenceCode: d.referenceCode,
        donorDisplayName: d.donorDisplayName,
        isAnonymous: d.isAnonymous,
        message: d.message,
        amount: Number(d.amount),
        channel: d.channel,
        paymentMethod: d.paymentMethod,
        proofUrl: d.proofUrl,
        status: d.status,
        rejectionReason: d.rejectionReason,
        createdBy: d.createdBy,
        verifiedBy: d.verifiedBy,
        approvedBy: d.approvedBy,
        createdAt: d.createdAt.toISOString(),
        paidAt: d.paidAt?.toISOString() ?? null,
      })),
    });
  } catch (err) {
    const code =
      err instanceof Error && err.message === "UNAUTHORIZED"
        ? 401
        : err instanceof Error && err.message === "FORBIDDEN"
          ? 403
          : 500;
    return NextResponse.json({ error: "Akses ditolak." }, { status: code });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole(["TREASURER", "SUPER_ADMIN"]);
    const form = await request.formData();

    const parsed = offlineDonationSchema.safeParse({
      campaignId: String(form.get("campaignId") ?? ""),
      donorDisplayName: String(form.get("donorDisplayName") ?? ""),
      amount: Number(form.get("amount") ?? 0),
      message: String(form.get("message") ?? ""),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data tidak valid." },
        { status: 400 }
      );
    }

    const campaign = await prisma.campaign.findUnique({
      where: { id: parsed.data.campaignId },
    });
    if (!campaign) {
      return NextResponse.json(
        { error: "Program tidak ditemukan." },
        { status: 404 }
      );
    }

    await assertOrgAccess(
      user,
      campaign.organizationId,
      "CAMPAIGN",
      campaign.slug
    );

    const proof = form.get("proof");
    if (!(proof instanceof File) || proof.size === 0) {
      return NextResponse.json(
        {
          error:
            "Berita acara / foto bukti penerimaan tunai wajib diunggah (JPG/PNG/WebP/PDF maks. 5 MB).",
        },
        { status: 400 }
      );
    }

    const saved = await saveValidatedUpload(proof);
    const referenceCode = generateReferenceCode("DON");

    const donation = await prisma.donation.create({
      data: {
        campaignId: campaign.id,
        referenceCode,
        donorDisplayName: parsed.data.donorDisplayName,
        isAnonymous: false,
        message: parsed.data.message || "Penerimaan donasi offline/tunai kampus.",
        amount: BigInt(parsed.data.amount),
        channel: "OFFLINE_CASH",
        paymentMethod: "TUNAI_OFFLINE",
        proofUrl: saved.url,
        status: "VERIFIED_STAGE_1",
        createdById: user.id,
        verifiedById: user.id,
      },
    });

    await writeAuditLog({
      actor: user,
      action: "CREATE_OFFLINE_DONATION",
      entityType: "DONATION",
      entityId: donation.referenceCode,
      metadata: {
        organizationId: campaign.organizationId,
        amount: parsed.data.amount,
        donorDisplayName: parsed.data.donorDisplayName,
      },
    });

    return NextResponse.json(
      {
        donation: {
          id: donation.id,
          referenceCode: donation.referenceCode,
          status: donation.status,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Silakan login." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "CROSS_UKM_FORBIDDEN") {
      return NextResponse.json(
        {
          error:
            "Akses ditolak: Anda hanya boleh mencatat donasi untuk program milik UKM Anda sendiri.",
        },
        { status: 403 }
      );
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json(
        { error: "Hanya Bendahara UKM atau Super Admin yang dapat mencatat donasi offline." },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal mencatat donasi offline." },
      { status: 400 }
    );
  }
}
