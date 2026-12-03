import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { assertOrgAccess, requireRole, writeAuditLog } from "@/lib/security/auth";
import { generateReferenceCode } from "@/lib/security/crypto";
import { saveValidatedUpload } from "@/lib/security/upload";
import { disbursementSchema } from "@/lib/validators/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireRole(["TREASURER", "AUDITOR", "SUPER_ADMIN"]);
    const where =
      user.role === "SUPER_ADMIN"
        ? {}
        : { campaign: { organizationId: user.organizationId ?? "__NONE__" } };

    const items = await prisma.disbursement.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        campaign: {
          select: {
            title: true,
            organization: { select: { shortName: true } },
          },
        },
        createdBy: { select: { id: true, name: true, role: true } },
        approvedBy: { select: { id: true, name: true, role: true } },
      },
    });

    return NextResponse.json({
      disbursements: items.map((d) => ({
        id: d.id,
        campaignId: d.campaignId,
        campaignTitle: d.campaign.title,
        organizationShortName: d.campaign.organization.shortName,
        referenceCode: d.referenceCode,
        category: d.category,
        recipientName: d.recipientName,
        description: d.description,
        amount: Number(d.amount),
        receiptUrl: d.receiptUrl,
        transferProofUrl: d.transferProofUrl,
        docPhotoUrl: d.docPhotoUrl,
        status: d.status,
        rejectionReason: d.rejectionReason,
        createdBy: d.createdBy,
        approvedBy: d.approvedBy,
        disbursedAt: d.disbursedAt.toISOString(),
        createdAt: d.createdAt.toISOString(),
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

    const parsed = disbursementSchema.safeParse({
      campaignId: String(form.get("campaignId") ?? ""),
      category: String(form.get("category") ?? ""),
      recipientName: String(form.get("recipientName") ?? ""),
      description: String(form.get("description") ?? ""),
      amount: Number(form.get("amount") ?? 0),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data penyaluran tidak valid." },
        { status: 400 }
      );
    }

    const campaign = await prisma.campaign.findUnique({
      where: { id: parsed.data.campaignId },
    });
    if (!campaign) {
      return NextResponse.json(
        { error: "Program donasi tidak ditemukan." },
        { status: 404 }
      );
    }

    await assertOrgAccess(
      user,
      campaign.organizationId,
      "CAMPAIGN",
      campaign.slug
    );

    const receiptFile = form.get("receipt");
    if (!(receiptFile instanceof File) || receiptFile.size === 0) {
      return NextResponse.json(
        {
          error:
            "Bukti nota / kwitansi / transfer wajib diunggah demi transparansi publik.",
        },
        { status: 400 }
      );
    }

    const savedReceipt = await saveValidatedUpload(receiptFile);

    let docPhotoUrl: string | null = null;
    const docPhoto = form.get("docPhoto");
    if (docPhoto instanceof File && docPhoto.size > 0) {
      const savedDoc = await saveValidatedUpload(docPhoto);
      docPhotoUrl = savedDoc.url;
    }

    const referenceCode = generateReferenceCode("OUT");
    const created = await prisma.disbursement.create({
      data: {
        campaignId: campaign.id,
        referenceCode,
        category: parsed.data.category,
        recipientName: parsed.data.recipientName,
        description: parsed.data.description,
        amount: BigInt(parsed.data.amount),
        receiptUrl: savedReceipt.url,
        docPhotoUrl,
        status: "PENDING_APPROVAL",
        createdById: user.id,
      },
    });

    await writeAuditLog({
      actor: user,
      action: "CREATE_DISBURSEMENT_REQUEST",
      entityType: "DISBURSEMENT",
      entityId: created.referenceCode,
      metadata: {
        organizationId: campaign.organizationId,
        amount: parsed.data.amount,
        recipientName: parsed.data.recipientName,
        category: parsed.data.category,
      },
    });

    return NextResponse.json(
      {
        disbursement: {
          id: created.id,
          referenceCode: created.referenceCode,
          status: created.status,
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
            "Akses ditolak: Anda tidak dapat mengajukan penyaluran dari dana program UKM lain.",
        },
        { status: 403 }
      );
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json(
        { error: "Hanya Bendahara UKM atau Super Admin yang dapat mengajukan penyaluran." },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal membuat pengajuan penyaluran." },
      { status: 400 }
    );
  }
}
