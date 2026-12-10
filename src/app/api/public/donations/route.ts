import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/db/prisma";
import { getClientIp, writeAuditLog } from "@/lib/security/auth";
import { encryptField, generateReferenceCode } from "@/lib/security/crypto";
import { createMidtransSnapTransaction } from "@/lib/security/midtrans";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { saveValidatedUpload } from "@/lib/security/upload";
import { publicDonationSchema } from "@/lib/validators/schemas";

export async function POST(request: NextRequest) {
  try {
    const ip = await getClientIp();
    const rate = checkRateLimit(`donate:${ip}`, 20, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak permintaan donasi. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    let rawInput: Record<string, unknown> = {};
    let proofFile: File | null = null;
    let honeypotValue = "";
    let turnstileToken = "";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      honeypotValue = String(form.get("websiteUrl") ?? "");
      turnstileToken = String(form.get("turnstileToken") ?? "");
      rawInput = {
        campaignId: String(form.get("campaignId") ?? ""),
        donorName: String(form.get("donorName") ?? ""),
        isAnonymous: form.get("isAnonymous") === "true",
        donorContact: String(form.get("donorContact") ?? ""),
        message: String(form.get("message") ?? ""),
        amount: Number(form.get("amount") ?? 0),
        channel: String(form.get("channel") ?? "MANUAL_TRANSFER"),
        paymentMethod: String(form.get("paymentMethod") ?? "TRANSFER_MANUAL"),
      };
      const f = form.get("proof");
      if (f instanceof File && f.size > 0) {
        proofFile = f;
      }
    } else {
      rawInput = (await request.json()) as Record<string, unknown>;
      honeypotValue = String(rawInput.websiteUrl ?? "");
      turnstileToken = String(rawInput.turnstileToken ?? "");
    }

    // Anti-bot Honeypot Trap: field tersembunyi yang tidak pernah diisi manusia
    if (honeypotValue.trim().length > 0) {
      await writeAuditLog({
        actorName: "Bot Terdeteksi",
        actorRole: "BOT_BLOCKED",
        action: "BLOCKED_HONEYPOT_DONATION",
        entityType: "SECURITY",
        entityId: ip,
      });
      return NextResponse.json(
        { error: "Permintaan ditolak oleh sistem anti-spam." },
        { status: 400 }
      );
    }

    // Verifikasi Cloudflare Turnstile (aktif penuh saat TURNSTILE_SECRET_KEY diset)
    const botCheck = await verifyTurnstileToken(turnstileToken, ip);
    if (!botCheck.ok) {
      return NextResponse.json(
        { error: botCheck.error || "Verifikasi anti-bot gagal." },
        { status: 400 }
      );
    }

    const parsed = publicDonationSchema.safeParse(rawInput);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Data donasi tidak valid.",
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const campaign = await prisma.campaign.findUnique({
      where: { id: data.campaignId },
    });
    if (!campaign || campaign.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Program donasi tidak ditemukan atau sudah ditutup." },
        { status: 404 }
      );
    }

    let proofUrl: string | null = null;
    if (data.channel === "MANUAL_TRANSFER") {
      if (!proofFile) {
        return NextResponse.json(
          {
            error:
              "Bukti transfer wajib diunggah (format JPG, PNG, WebP, atau PDF maks. 5 MB).",
          },
          { status: 400 }
        );
      }
      const saved = await saveValidatedUpload(proofFile);
      proofUrl = saved.url;
    }

    const referenceCode = generateReferenceCode("DON");
    const donorDisplayName =
      data.isAnonymous || !data.donorName
        ? "Hamba Allah (Anonim)"
        : data.donorName;
    const donorContactEnc = data.donorContact
      ? encryptField(data.donorContact)
      : null;

    const isGateway = data.channel === "GATEWAY";
    const gatewayOrderId = isGateway ? `ORD-${referenceCode}` : null;

    const donation = await prisma.donation.create({
      data: {
        campaignId: campaign.id,
        referenceCode,
        donorDisplayName,
        isAnonymous: data.isAnonymous || !data.donorName,
        donorContactEnc,
        message: data.message || null,
        amount: BigInt(data.amount),
        channel: data.channel,
        paymentMethod: data.paymentMethod,
        gatewayOrderId,
        gatewayStatus: isGateway ? "pending" : null,
        proofUrl,
        status: isGateway ? "PENDING_PAYMENT" : "PENDING_VERIFICATION",
      },
    });

    let snapRedirectUrl: string | null = null;
    let gatewayMode: "midtrans_snap" | "local_simulator" = "local_simulator";
    let qrisQrDataUrl: string | null = null;
    if (isGateway && gatewayOrderId) {
      const origin = new URL(request.url).origin;
      const snap = await createMidtransSnapTransaction({
        orderId: gatewayOrderId,
        grossAmount: data.amount,
        campaignTitle: campaign.title,
        donorDisplayName,
        paymentMethod: data.paymentMethod,
        finishRedirectUrl: `${origin}/cek-donasi?code=${encodeURIComponent(referenceCode)}`,
      });
      snapRedirectUrl = snap.redirectUrl;
      gatewayMode = snap.mode;

      if (data.paymentMethod === "QRIS") {
        const qrContent =
          snapRedirectUrl ||
          `PEDULI-KAMPUS-QRIS|ORDER:${gatewayOrderId}|REF:${referenceCode}|IDR:${data.amount}`;
        qrisQrDataUrl = await QRCode.toDataURL(qrContent, {
          width: 220,
          margin: 2,
        });
      }
    }

    await writeAuditLog({
      actorName: donorDisplayName,
      actorRole: "PUBLIC_DONOR",
      action: isGateway
        ? "CREATE_GATEWAY_DONATION"
        : "SUBMIT_MANUAL_DONATION",
      entityType: "DONATION",
      entityId: donation.referenceCode,
      metadata: {
        campaignSlug: campaign.slug,
        channel: data.channel,
        paymentMethod: data.paymentMethod,
        amount: data.amount,
        gatewayMode: isGateway ? gatewayMode : undefined,
      },
    });

    return NextResponse.json(
      {
        donation: {
          id: donation.id,
          referenceCode: donation.referenceCode,
          gatewayOrderId: donation.gatewayOrderId,
          donorDisplayName: donation.donorDisplayName,
          amount: Number(donation.amount),
          channel: donation.channel,
          paymentMethod: donation.paymentMethod,
          status: donation.status,
          sandboxMode: (process.env.MIDTRANS_MODE || "sandbox") === "sandbox",
          gatewayMode,
          snapRedirectUrl,
          qrisQrDataUrl,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses donasi.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
