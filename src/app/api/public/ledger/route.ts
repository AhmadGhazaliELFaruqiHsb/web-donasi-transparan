import { NextRequest, NextResponse } from "next/server";
import { getPublicLedger, verifyLedgerIntegrity } from "@/lib/db/ledger";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const campaignId = searchParams.get("campaignId") ?? "ALL";
    const entryType = searchParams.get("entryType") ?? "ALL";
    const search = searchParams.get("search") ?? "";

    const [entries, integrity] = await Promise.all([
      getPublicLedger({ campaignId, entryType, search }),
      verifyLedgerIntegrity(),
    ]);

    let totalIn = 0;
    let totalOut = 0;
    for (const item of entries) {
      if (item.entryType === "IN") totalIn += item.amount;
      else if (item.entryType === "OUT") totalOut += item.amount;
      else if (item.entryType === "ADJUSTMENT") totalIn += item.amount;
    }

    return NextResponse.json({
      entries,
      summary: {
        totalIn,
        totalOut,
        netBalance: totalIn - totalOut,
        count: entries.length,
      },
      integrity,
    });
  } catch (err) {
    console.error("GET /api/public/ledger error:", err);
    return NextResponse.json(
      { error: "Gagal memuat buku kas publik." },
      { status: 500 }
    );
  }
}
