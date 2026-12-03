import { NextResponse } from "next/server";
import { clearSession, getCurrentUser, writeAuditLog } from "@/lib/security/auth";

export async function POST() {
  const user = await getCurrentUser();
  if (user) {
    await writeAuditLog({
      actor: user,
      action: "LOGOUT",
      entityType: "USER",
      entityId: user.id,
    });
  }
  await clearSession();
  return NextResponse.json({ ok: true });
}
