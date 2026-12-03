import { NextResponse } from "next/server";
import { getPublicCampaignSummaries } from "@/lib/db/ledger";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const campaigns = await getPublicCampaignSummaries();
    return NextResponse.json({ campaigns });
  } catch (err) {
    console.error("GET /api/public/campaigns error:", err);
    return NextResponse.json(
      { error: "Gagal memuat daftar program donasi." },
      { status: 500 }
    );
  }
}
