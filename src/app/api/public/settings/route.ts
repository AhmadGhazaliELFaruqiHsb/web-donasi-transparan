import { NextResponse } from "next/server";
import { getOrgSettings } from "@/lib/db/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getOrgSettings();
  return NextResponse.json({ settings });
}
