import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { appendLedgerEntryTx } from "@/lib/db/ledger";
import { sendDonationReceiptEmail } from "@/lib/notifications/email";
import { writeAuditLog } from "@/lib/security/auth";
import { saveGatewaySettlementSlip } from "@/lib/security/gateway-receipt";
import {
  verifyMidtransSignature,
  verifyMidtransStatusServerToServer,
} from "@/lib/security/midtrans";
import { midtransWebhookSchema } from "@/lib/validators/schemas";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = midtransWebhookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload webhook Midtrans tidak valid." },
        { status: 400 }
      );
    }

    const payload = parsed.data;
    const isValidSig = verifyMidtransSignature({
      orderId: payload.order_id,
      statusCode: payload.status_code,
      grossAmount: payload.gross_amount,
      signatureKey: payload.signature_key,
    });

    if (!isValidSig) {
      await writeAuditLog({
        actorName: "Midtrans Webhook",
        actorRole: "WEBHOOK",
        action: "REJECTED_INVALID_SIGNATURE",
        entityType: "DONATION",
        entityId: payload.order_id,
        metadata: { statusCode: payload.status_code },
      });
      return NextResponse.json(
        { error: "Signature HMAC-SHA512 tidak valid." },
        { status: 403 }
      );
    }

    const donation = await prisma.donation.findUnique({
      where: { gatewayOrderId: payload.order_id },
      include: { campaign: { select: { title: true } } },
    });

    if (!donation) {
      return NextResponse.json(
        { error: "Order ID tidak ditemukan." },
        { status: 404 }
      );
    }

    // Cek nominal harus cocok persis (cegah manipulasi nominal)
    const webhookAmount = BigInt(Math.round(Number(payload.gross_amount)));
    if (webhookAmount !== donation.amount) {
      await writeAuditLog({
        actorName: "Midtrans Webhook",
        actorRole: "WEBHOOK",
        action: "REJECTED_AMOUNT_MISMATCH",
        entityType: "DONATION",
        entityId: donation.referenceCode,
        metadata: {
          expected: Number(donation.amount),
          received: Number(webhookAmount),
        },
      });
      return NextResponse.json(
        { error: "Nominal pembayaran tidak cocok dengan pesanan." },
        { status: 400 }
      );
    }

    // Idempotency guard: jika sudah APPROVED, jangan duplikasi Buku Kas
    if (donation.status === "APPROVED") {
      return NextResponse.json({
        ok: true,
        idempotent: true,
        referenceCode: donation.referenceCode,
      });
    }

    const txStatus = payload.transaction_status.toLowerCase();
    const isSettled =
      txStatus === "settlement" ||
      (txStatus === "capture" && payload.fraud_status !== "challenge");

    if (isSettled) {
      // Verifikasi 2 arah langsung ke server Midtrans (Server-to-Server Re-Check)
      const s2s = await verifyMidtransStatusServerToServer({
        orderId: payload.order_id,
        expectedAmount: donation.amount,
      });

      if (!s2s.verified) {
        await writeAuditLog({
          actorName: "Midtrans Server-to-Server Guard",
          actorRole: "WEBHOOK",
          action: "REJECTED_UNVERIFIED_SETTLEMENT",
          entityType: "DONATION",
          entityId: donation.referenceCode,
          metadata: { orderId: payload.order_id, apiStatus: s2s.status },
        });
        return NextResponse.json(
          { error: "Verifikasi 2 arah Midtrans belum berstatus settlement." },
          { status: 409 }
        );
      }

      const settledAt = new Date();
      const slip = await saveGatewaySettlementSlip({
        referenceCode: donation.referenceCode,
        gatewayOrderId: payload.order_id,
        transactionId: s2s.transactionId || payload.order_id,
        paymentMethod: donation.paymentMethod,
        donorDisplayName: donation.donorDisplayName,
        campaignTitle: donation.campaign.title,
        amount: Number(donation.amount),
        settledAt,
        verificationMode: s2s.mode,
      });

      const result = await prisma.$transaction(async (tx) => {
        const updated = await tx.donation.update({
          where: { id: donation.id },
          data: {
            gatewayStatus: txStatus,
            proofUrl: slip.url,
            status: "APPROVED",
            paidAt: settledAt,
          },
        });

        const ledger = await appendLedgerEntryTx(tx, {
          campaignId: updated.campaignId,
          entryType: "IN",
          refType: "DONATION",
          refId: updated.id,
          referenceCode: updated.referenceCode,
          title: `Donasi Masuk via Payment Gateway (${updated.paymentMethod})`,
          actorDisplay: updated.donorDisplayName,
          channelOrCategory: "Payment Gateway (Otomatis)",
          amount: updated.amount,
          proofUrl: slip.url,
          recordedAt: settledAt,
        });

        return { updated, ledger };
      });

      await writeAuditLog({
        actorName: "Midtrans Webhook Verified",
        actorRole: "WEBHOOK",
        action: "SETTLE_GATEWAY_DONATION",
        entityType: "DONATION",
        entityId: donation.referenceCode,
        metadata: {
          orderId: payload.order_id,
          ledgerSeqId: result.ledger.seqId,
          entryHash: result.ledger.entryHash,
        },
      });

      // Kirim kuitansi email otomatis jika email donatur & Resend API tersedia
      await sendDonationReceiptEmail({
        donorContactEnc: donation.donorContactEnc,
        donorDisplayName: donation.donorDisplayName,
        referenceCode: donation.referenceCode,
        campaignTitle: donation.campaign.title,
        amount: Number(donation.amount),
        ledgerSeqId: result.ledger.seqId,
        entryHash: result.ledger.entryHash,
        originUrl: new URL(request.url).origin,
      }).catch(() => {});

      return NextResponse.json({
        ok: true,
        referenceCode: donation.referenceCode,
        ledgerSeqId: result.ledger.seqId,
        entryHash: result.ledger.entryHash,
      });
    }

    if (["deny", "cancel", "expire"].includes(txStatus)) {
      await prisma.donation.update({
        where: { id: donation.id },
        data: {
          gatewayStatus: txStatus,
          status: "REJECTED",
          rejectionReason: `Pembayaran gateway berstatus: ${txStatus}`,
        },
      });
    }

    return NextResponse.json({ ok: true, status: txStatus });
  } catch (err) {
    console.error("POST /api/webhooks/midtrans error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan pemrosesan webhook." },
      { status: 500 }
    );
  }
}
