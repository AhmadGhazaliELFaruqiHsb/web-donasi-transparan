import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = (searchParams.get("code") || "").trim().toUpperCase();

  if (!code || code.length < 6) {
    return NextResponse.json(
      { error: "Masukkan kode referensi donasi yang valid (contoh: DON-2026-GW001)." },
      { status: 400 }
    );
  }

  const donation = await prisma.donation.findUnique({
    where: { referenceCode: code },
    include: {
      campaign: { select: { title: true, slug: true } },
    },
  });

  if (!donation) {
    return NextResponse.json(
      { error: "Kode referensi donasi tidak ditemukan." },
      { status: 404 }
    );
  }

  const ledgerEntry = await prisma.ledgerEntry.findFirst({
    where: { refType: "DONATION", refId: donation.id },
    select: { seqId: true, entryHash: true, recordedAt: true },
  });

  const origin = new URL(request.url).origin;
  const verifyUrl = `${origin}/cek-donasi?code=${encodeURIComponent(donation.referenceCode)}`;
  const receiptQrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 150,
    margin: 1,
  });

  // Never expose donorContactEnc (PII) to public lookup
  return NextResponse.json({
    donation: {
      referenceCode: donation.referenceCode,
      campaignTitle: donation.campaign.title,
      campaignSlug: donation.campaign.slug,
      donorDisplayName: donation.donorDisplayName,
      isAnonymous: donation.isAnonymous,
      amount: Number(donation.amount),
      channel: donation.channel,
      paymentMethod: donation.paymentMethod,
      status: donation.status,
      rejectionReason: donation.rejectionReason,
      paidAt: donation.paidAt?.toISOString() ?? null,
      createdAt: donation.createdAt.toISOString(),
      ledgerSeqId: ledgerEntry?.seqId ?? null,
      ledgerHash: ledgerEntry?.entryHash ?? null,
      receiptQrDataUrl,
      verifyUrl,
    },
  });
}
