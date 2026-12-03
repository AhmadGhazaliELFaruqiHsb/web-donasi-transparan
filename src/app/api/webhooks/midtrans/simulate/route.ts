import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { computeMidtransSignature } from "@/lib/security/midtrans";
import { POST as handleMidtransWebhook } from "../route";

/**
 * Simulator pembayaran Midtrans Sandbox khusus pengembangan lokal.
 * Menghasilkan signature HMAC-SHA512 asli dan memanggil handler webhook resmi.
 */
export async function POST(request: NextRequest) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.MIDTRANS_MODE !== "sandbox"
  ) {
    return NextResponse.json(
      { error: "Simulator hanya tersedia pada mode sandbox." },
      { status: 403 }
    );
  }

  try {
    const { orderId } = (await request.json()) as { orderId?: string };
    if (!orderId) {
      return NextResponse.json(
        { error: "orderId wajib diisi." },
        { status: 400 }
      );
    }

    const donation = await prisma.donation.findUnique({
      where: { gatewayOrderId: orderId },
    });
    if (!donation) {
      return NextResponse.json(
        { error: "Transaksi gateway tidak ditemukan." },
        { status: 404 }
      );
    }

    const statusCode = "200";
    const grossAmount = `${donation.amount.toString()}.00`;
    const signatureKey = computeMidtransSignature(
      orderId,
      statusCode,
      grossAmount
    );

    const syntheticRequest = new NextRequest(request.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        order_id: orderId,
        status_code: statusCode,
        gross_amount: grossAmount,
        signature_key: signatureKey,
        transaction_status: "settlement",
        payment_type: donation.paymentMethod.toLowerCase(),
        fraud_status: "accept",
      }),
    });

    return handleMidtransWebhook(syntheticRequest);
  } catch (err) {
    console.error("POST /api/webhooks/midtrans/simulate error:", err);
    return NextResponse.json(
      { error: "Gagal menjalankan simulasi pembayaran sandbox." },
      { status: 500 }
    );
  }
}
