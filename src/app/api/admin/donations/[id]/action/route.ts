import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { appendLedgerEntryTx } from "@/lib/db/ledger";
import { sendDonationReceiptEmail } from "@/lib/notifications/email";
import { assertOrgAccess, requireRole, writeAuditLog } from "@/lib/security/auth";
import { approvalActionSchema } from "@/lib/validators/schemas";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["TREASURER", "AUDITOR", "SUPER_ADMIN"]);
    const { id } = await context.params;
    const body = await request.json();
    const parsed = approvalActionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Aksi tidak valid." },
        { status: 400 }
      );
    }

    const donation = await prisma.donation.findUnique({
      where: { id },
      include: { campaign: { select: { title: true, organizationId: true } } },
    });
    if (!donation) {
      return NextResponse.json(
        { error: "Data donasi tidak ditemukan." },
        { status: 404 }
      );
    }

    await assertOrgAccess(
      user,
      donation.campaign.organizationId,
      "DONATION",
      donation.referenceCode
    );

    if (donation.status === "APPROVED" || donation.status === "REJECTED") {
      return NextResponse.json(
        { error: "Transaksi ini sudah final dan tidak dapat diubah." },
        { status: 409 }
      );
    }

    const { action, reason } = parsed.data;

    if (action === "VERIFY_STAGE_1") {
      if (!["TREASURER", "SUPER_ADMIN"].includes(user.role)) {
        return NextResponse.json(
          { error: "Tahap 1 hanya dilakukan oleh Bendahara." },
          { status: 403 }
        );
      }
      if (donation.status !== "PENDING_VERIFICATION") {
        return NextResponse.json(
          { error: "Status donasi tidak dalam antrean cek Bendahara." },
          { status: 400 }
        );
      }

      const updated = await prisma.donation.update({
        where: { id },
        data: {
          status: "VERIFIED_STAGE_1",
          verifiedById: user.id,
        },
      });

      await writeAuditLog({
        actor: user,
        action: "VERIFY_DONATION_STAGE_1",
        entityType: "DONATION",
        entityId: donation.referenceCode,
        metadata: { amount: Number(donation.amount) },
      });

      return NextResponse.json({ ok: true, status: updated.status });
    }

    if (action === "APPROVE") {
      if (!["AUDITOR", "SUPER_ADMIN"].includes(user.role)) {
        return NextResponse.json(
          { error: "Persetujuan akhir ke Buku Kas hanya dilakukan oleh Auditor / Ketua." },
          { status: 403 }
        );
      }
      if (donation.status !== "VERIFIED_STAGE_1") {
        return NextResponse.json(
          { error: "Donasi harus melewati verifikasi Tahap 1 (Bendahara) terlebih dahulu." },
          { status: 400 }
        );
      }
      // Separation of Duties (Maker-Checker): tidak boleh menyetujui transaksi sendiri
      if (
        donation.createdById === user.id ||
        donation.verifiedById === user.id
      ) {
        await writeAuditLog({
          actor: user,
          action: "BLOCKED_SELF_APPROVAL_DONATION",
          entityType: "DONATION",
          entityId: donation.referenceCode,
        });
        return NextResponse.json(
          {
            error:
              "Pelanggaran prinsip Maker-Checker: Anda tidak boleh menyetujui transaksi yang Anda input/verifikasi sendiri.",
          },
          { status: 403 }
        );
      }

      const ledger = await prisma.$transaction(async (tx) => {
        const updated = await tx.donation.update({
          where: { id },
          data: {
            status: "APPROVED",
            approvedById: user.id,
            paidAt: new Date(),
          },
        });

        const channelTitle =
          updated.channel === "OFFLINE_CASH"
            ? "Donasi Offline / Tunai (Terverifikasi Maker-Checker)"
            : "Transfer Manual / QRIS Statis (Terverifikasi)";

        const channelCat =
          updated.channel === "OFFLINE_CASH"
            ? "Donasi Offline / Tunai"
            : "Transfer Bank / QRIS Statis";

        return appendLedgerEntryTx(tx, {
          campaignId: updated.campaignId,
          entryType: "IN",
          refType: "DONATION",
          refId: updated.id,
          referenceCode: updated.referenceCode,
          title: channelTitle,
          actorDisplay: updated.donorDisplayName,
          channelOrCategory: channelCat,
          amount: updated.amount,
          proofUrl: updated.proofUrl,
        });
      });

      await writeAuditLog({
        actor: user,
        action: "APPROVE_DONATION_TO_LEDGER",
        entityType: "DONATION",
        entityId: donation.referenceCode,
        metadata: {
          ledgerSeqId: ledger.seqId,
          entryHash: ledger.entryHash,
          amount: Number(donation.amount),
        },
      });

      await sendDonationReceiptEmail({
        donorContactEnc: donation.donorContactEnc,
        donorDisplayName: donation.donorDisplayName,
        referenceCode: donation.referenceCode,
        campaignTitle: donation.campaign.title,
        amount: Number(donation.amount),
        ledgerSeqId: ledger.seqId,
        entryHash: ledger.entryHash,
        originUrl: new URL(request.url).origin,
      }).catch(() => {});

      return NextResponse.json({
        ok: true,
        status: "APPROVED",
        ledgerSeqId: ledger.seqId,
      });
    }

    if (action === "REJECT") {
      if (!reason || reason.length < 5) {
        return NextResponse.json(
          { error: "Alasan penolakan wajib diisi minimal 5 karakter." },
          { status: 400 }
        );
      }

      await prisma.donation.update({
        where: { id },
        data: {
          status: "REJECTED",
          rejectionReason: reason,
        },
      });

      await writeAuditLog({
        actor: user,
        action: "REJECT_DONATION",
        entityType: "DONATION",
        entityId: donation.referenceCode,
        metadata: { reason },
      });

      return NextResponse.json({ ok: true, status: "REJECTED" });
    }

    return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Silakan login." }, { status: 401 });
    }
    if (err instanceof Error && err.message === "CROSS_UKM_FORBIDDEN") {
      return NextResponse.json(
        {
          error:
            "Akses ditolak: Transaksi ini milik UKM lain. Kejadian ini dicatat di Audit Log.",
        },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memproses aksi." },
      { status: 400 }
    );
  }
}
