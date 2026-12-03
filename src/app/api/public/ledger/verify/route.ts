import { NextResponse } from "next/server";
import { verifyLedgerIntegrity } from "@/lib/db/ledger";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await verifyLedgerIntegrity();
    return NextResponse.json(result);
  } catch (err) {
    console.error("GET /api/public/ledger/verify error:", err);
    return NextResponse.json(
      { error: "Gagal memverifikasi integritas buku kas." },
      { status: 500 }
    );
  }
}
