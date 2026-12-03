import { NextRequest, NextResponse } from "next/server";
import { getOrgSettings, saveOrgSettings } from "@/lib/db/settings";
import { requireRole, writeAuditLog } from "@/lib/security/auth";
import { orgSettingsSchema } from "@/lib/validators/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireRole(["SUPER_ADMIN", "AUDITOR", "TREASURER"]);
    const settings = await getOrgSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    const code =
      err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json({ error: "Akses ditolak." }, { status: code });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const actor = await requireRole(["SUPER_ADMIN"]);
    const body = await request.json();
    const parsed = orgSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Data pengaturan organisasi tidak valid.",
        },
        { status: 400 }
      );
    }

    const saved = await saveOrgSettings(parsed.data);

    await writeAuditLog({
      actor,
      action: "UPDATE_ORG_SETTINGS",
      entityType: "SETTINGS",
      entityId: "ORG_PROFILE",
      metadata: {
        orgName: saved.orgName,
        bankName: saved.bankName,
        bankAccount: saved.bankAccount,
      },
    });

    return NextResponse.json({ ok: true, settings: saved });
  } catch (err) {
    const code =
      err instanceof Error && err.message === "UNAUTHORIZED"
        ? 401
        : err instanceof Error && err.message === "FORBIDDEN"
          ? 403
          : 400;
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal menyimpan pengaturan organisasi.",
      },
      { status: code }
    );
  }
}
