import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { verifyLedgerIntegrity } from "@/lib/db/ledger";
import { hasRealMidtransKey } from "@/lib/security/midtrans";
import {
  isCloudStorageEnabled,
  isNetlifyBlobsEnabled,
} from "@/lib/security/upload";
import { isEmailNotifierEnabled } from "@/lib/notifications/email";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [campaignCount, integrity] = await Promise.all([
      prisma.campaign.count(),
      verifyLedgerIntegrity(),
    ]);

    return NextResponse.json({
      status: integrity.valid ? "healthy" : "degraded_integrity_mismatch",
      timestamp: new Date().toISOString(),
      database: "connected",
      campaigns: campaignCount,
      ledger: {
        valid: integrity.valid,
        totalEntries: integrity.totalEntries,
        latestHashPrefix: integrity.latestHash.slice(0, 16),
      },
      integrations: {
        midtransGateway: hasRealMidtransKey() ? "live_or_real_sandbox" : "local_simulator",
        fileStorage: isNetlifyBlobsEnabled()
          ? "netlify_blobs"
          : isCloudStorageEnabled()
            ? "supabase_cloud"
            : "local_disk",
        emailReceipt: isEmailNotifierEnabled() ? "resend_enabled" : "not_configured",
        turnstileAntiBot: Boolean(process.env.TURNSTILE_SECRET_KEY) ? "enabled" : "honeypot_only",
      },
    });
  } catch {
    return NextResponse.json(
      { status: "unhealthy", database: "error" },
      { status: 503 }
    );
  }
}
