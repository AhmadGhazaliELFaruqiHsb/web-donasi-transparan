import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireRole } from "@/lib/security/auth";
import { decryptField } from "@/lib/security/crypto";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireRole(["SUPER_ADMIN"]);
    const [registrations, organizations] = await Promise.all([
      prisma.ukmRegistration.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.organization.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { campaigns: true, users: true } },
        },
      }),
    ]);

    return NextResponse.json({
      registrations: registrations.map((r) => ({
        id: r.id,
        registrationCode: r.registrationCode,
        ukmName: r.ukmName,
        shortName: r.shortName,
        facultyOrLevel: r.facultyOrLevel,
        officialEmail: r.officialEmail,
        socialMedia: r.socialMedia,
        secretariatAddress: r.secretariatAddress,
        chairName: r.chairName,
        chairNim: r.chairNim,
        chairEmail: r.chairEmail,
        chairPhone: (() => {
          try {
            return decryptField(r.chairPhoneEnc);
          } catch {
            return "-";
          }
        })(),
        chairKtmUrl: r.chairKtmUrl,
        treasurerName: r.treasurerName,
        treasurerNim: r.treasurerNim,
        treasurerEmail: r.treasurerEmail,
        treasurerPhone: (() => {
          try {
            return decryptField(r.treasurerPhoneEnc);
          } catch {
            return "-";
          }
        })(),
        treasurerKtmUrl: r.treasurerKtmUrl,
        skDocumentUrl: r.skDocumentUrl,
        mandateLetterUrl: r.mandateLetterUrl,
        bankName: r.bankName,
        bankAccount: r.bankAccount,
        bankHolder: r.bankHolder,
        bankBookUrl: r.bankBookUrl,
        status: r.status,
        rejectionReason: r.rejectionReason,
        createdAt: r.createdAt.toISOString(),
      })),
      organizations: organizations.map((o) => ({
        id: o.id,
        slug: o.slug,
        name: o.name,
        shortName: o.shortName,
        facultyOrLevel: o.facultyOrLevel,
        officialEmail: o.officialEmail,
        bankName: o.bankName,
        bankAccount: o.bankAccount,
        bankHolder: o.bankHolder,
        chairName: o.chairName,
        treasurerName: o.treasurerName,
        isVerified: o.isVerified,
        isActive: o.isActive,
        campaignCount: o._count.campaigns,
        userCount: o._count.users,
      })),
    });
  } catch (err) {
    const code =
      err instanceof Error && err.message === "UNAUTHORIZED" ? 401 : 403;
    return NextResponse.json(
      { error: "Hanya Super Admin yang dapat memverifikasi pendaftaran UKM." },
      { status: code }
    );
  }
}
