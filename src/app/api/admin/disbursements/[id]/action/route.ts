import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { appendLedgerEntryTx } from "@/lib/db/ledger";
import { assertOrgAccess, requireRole, writeAuditLog } from "@/lib/security/auth";
import { approvalActionSchema } from "@/lib/validators/schemas";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["AUDITOR", "SUPER_ADMIN"]);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = approvalActionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
    }

    const item = await prisma.disbursement.findUnique({
      where: { id },
      include: { campaign: { select: { organizationId: true } } },
    });
    if (!item) {
      return NextResponse.json(
        { error: "Data penyaluran tidak ditemukan." },
        { status: 404 }
      );
    }

    await assertOrgAccess(
      user,
      item.campaign.organizationId,
      "DISBURSEMENT",
      item.referenceCode
    );

    if (item.status !== "PENDING_APPROVAL") {
      return NextResponse.json(
        { error: "Pengajuan penyaluran ini sudah diproses sebelumnya." },
        { status: 409 }
      );
    }

    if (parsed.data.action === "APPROVE") {
      // Maker-Checker guard: penginput tidak boleh menyetujui pengajuannya sendiri
      if (item.createdById === user.id) {
        await writeAuditLog({
          actor: user,
          action: "BLOCKED_SELF_APPROVAL_DISBURSEMENT",
          entityType: "DISBURSEMENT",
          entityId: item.referenceCode,
        });
        return NextResponse.json(
          {
            error:
              "Pelanggaran prinsip Maker-Checker: Penginput penyaluran tidak boleh menyetujui pencairannya sendiri. Gunakan akun Auditor / Ketua.",
          },
          { status: 403 }
        );
      }

      const ledger = await prisma.$transaction(async (tx) => {
        const updated = await tx.disbursement.update({
          where: { id },
          data: {
            status: "APPROVED",
            approvedById: user.id,
            disbursedAt: new Date(),
          },
        });

        return appendLedgerEntryTx(tx, {
          campaignId: updated.campaignId,
          entryType: "OUT",
          refType: "DISBURSEMENT",
          refId: updated.id,
          referenceCode: updated.referenceCode,
          title: `Penyaluran: ${updated.description.slice(0, 90)}`,
          actorDisplay: updated.recipientName,
          channelOrCategory: updated.category,
          amount: updated.amount,
          proofUrl: updated.receiptUrl,
          secondaryProofUrl: updated.docPhotoUrl,
        });
      });

      await writeAuditLog({
        actor: user,
        action: "APPROVE_DISBURSEMENT_TO_LEDGER",
        entityType: "DISBURSEMENT",
        entityId: item.referenceCode,
        metadata: {
          amount: Number(item.amount),
          ledgerSeqId: ledger.seqId,
          entryHash: ledger.entryHash,
        },
      });

      return NextResponse.json({
        ok: true,
        status: "APPROVED",
        ledgerSeqId: ledger.seqId,
      });
    }

    if (parsed.data.action === "REJECT") {
      if (!parsed.data.reason || parsed.data.reason.length < 5) {
        return NextResponse.json(
          { error: "Alasan penolakan minimal 5 karakter." },
          { status: 400 }
        );
      }

      await prisma.disbursement.update({
        where: { id },
        data: {
          status: "REJECTED",
          rejectionReason: parsed.data.reason,
        },
      });

      await writeAuditLog({
        actor: user,
        action: "REJECT_DISBURSEMENT",
        entityType: "DISBURSEMENT",
        entityId: item.referenceCode,
        metadata: { reason: parsed.data.reason },
      });

      return NextResponse.json({ ok: true, status: "REJECTED" });
    }

    return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Silakan login." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "CROSS_UKM_FORBIDDEN") {
      return NextResponse.json(
        {
          error:
            "Akses ditolak: Penyaluran ini milik UKM lain. Percobaan dicatat di Audit Log.",
        },
        { status: 403 }
      );
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json(
        { error: "Hanya Ketua / Auditor UKM atau Super Admin yang dapat menyetujui penyaluran." },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memproses penyaluran." },
      { status: 400 }
    );
  }
}
