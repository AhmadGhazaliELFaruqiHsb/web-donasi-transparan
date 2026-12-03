import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { appendLedgerEntryTx } from "@/lib/db/ledger";
import { assertOrgAccess, requireRole, writeAuditLog } from "@/lib/security/auth";
import { generateReferenceCode } from "@/lib/security/crypto";
import { ledgerAdjustmentSchema } from "@/lib/validators/schemas";

/**
 * Pencatatan koreksi akuntansi resmi (Append-Only ADJUSTMENT).
 * Tidak menghapus riwayat lama; menambah baris penyesuaian yang tetap terikat SHA-256 Hash Chain.
 */
export async function POST(request: NextRequest) {
  try {
    const actor = await requireRole(["AUDITOR", "SUPER_ADMIN"]);
    const body = await request.json();
    const parsed = ledgerAdjustmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data koreksi tidak valid." },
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
      actor,
      campaign.organizationId,
      "LEDGER",
      campaign.slug
    );

    const referenceCode = generateReferenceCode("COR");
    const entry = await prisma.$transaction(async (tx) => {
      return appendLedgerEntryTx(tx, {
        campaignId: campaign.id,
        entryType: "ADJUSTMENT",
        refType: "CORRECTION",
        refId: referenceCode,
        referenceCode,
        title: `Koreksi Audit: ${parsed.data.reason}`,
        actorDisplay: `${actor.name} (${actor.role})`,
        channelOrCategory: "Koreksi Audit (Append-Only)",
        amount: BigInt(parsed.data.amount),
      });
    });

    await writeAuditLog({
      actor,
      action: "RECORD_LEDGER_ADJUSTMENT",
      entityType: "LEDGER",
      entityId: referenceCode,
      metadata: {
        campaignId: campaign.id,
        amount: parsed.data.amount,
        reason: parsed.data.reason,
        ledgerSeqId: entry.seqId,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        referenceCode,
        ledgerSeqId: entry.seqId,
        entryHash: entry.entryHash,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "CROSS_UKM_FORBIDDEN") {
      return NextResponse.json(
        {
          error:
            "Akses ditolak: Anda hanya boleh mencatat koreksi pada program milik UKM Anda sendiri.",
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
      { error: err instanceof Error ? err.message : "Gagal mencatat koreksi." },
      { status: code }
    );
  }
}
