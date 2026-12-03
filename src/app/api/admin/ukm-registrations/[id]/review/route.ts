import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/db/prisma";
import { requireRole, writeAuditLog } from "@/lib/security/auth";
import { encryptField, hashPassword } from "@/lib/security/crypto";
import { buildOtpAuthUri, generateTotpSecret } from "@/lib/security/totp";
import { slugify } from "@/lib/utils/format";

function generateStrongTempPassword(prefix: string): string {
  const rand = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `${prefix}#${rand}26`;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireRole(["SUPER_ADMIN"]);
    const { id } = await context.params;
    const body = (await request.json()) as {
      action?: "APPROVE" | "REJECT";
      reason?: string;
    };

    const reg = await prisma.ukmRegistration.findUnique({ where: { id } });
    if (!reg) {
      return NextResponse.json(
        { error: "Pengajuan pendaftaran UKM tidak ditemukan." },
        { status: 404 }
      );
    }

    if (reg.status !== "PENDING_REVIEW") {
      return NextResponse.json(
        { error: "Pengajuan UKM ini sudah diproses sebelumnya." },
        { status: 409 }
      );
    }

    if (body.action === "REJECT") {
      const reason = (body.reason || "").trim();
      if (reason.length < 5) {
        return NextResponse.json(
          { error: "Alasan penolakan minimal 5 karakter." },
          { status: 400 }
        );
      }

      await prisma.ukmRegistration.update({
        where: { id },
        data: {
          status: "REJECTED",
          rejectionReason: reason,
          reviewedById: actor.id,
          reviewedAt: new Date(),
        },
      });

      await writeAuditLog({
        actor,
        action: "REJECT_UKM_REGISTRATION",
        entityType: "UKM_REGISTRATION",
        entityId: reg.registrationCode,
        metadata: { ukmName: reg.ukmName, reason },
      });

      return NextResponse.json({ ok: true, status: "REJECTED" });
    }

    if (body.action === "APPROVE") {
      // Pastikan email Ketua & Bendahara masih tersedia
      const dupUsers = await prisma.user.findMany({
        where: {
          email: { in: [reg.chairEmail, reg.treasurerEmail] },
        },
      });
      if (dupUsers.length > 0) {
        return NextResponse.json(
          {
            error: `Email ${dupUsers[0].email} sudah terdaftar. Tolak pengajuan atau minta email berbeda.`,
          },
          { status: 409 }
        );
      }

      const baseSlug = slugify(reg.shortName || reg.ukmName);
      const dupOrg = await prisma.organization.findUnique({
        where: { slug: baseSlug },
      });
      const slug = dupOrg
        ? `${baseSlug}-${Date.now().toString().slice(-4)}`
        : baseSlug;

      const chairTempPass = generateStrongTempPassword("Ketua");
      const treasurerTempPass = generateStrongTempPassword("Bend");
      const chairSecret = generateTotpSecret();
      const treasurerSecret = generateTotpSecret();

      const created = await prisma.$transaction(async (tx) => {
        const org = await tx.organization.create({
          data: {
            slug,
            name: reg.ukmName,
            shortName: reg.shortName,
            facultyOrLevel: reg.facultyOrLevel,
            officialEmail: reg.officialEmail,
            socialMedia: reg.socialMedia,
            secretariatAddress: reg.secretariatAddress,
            bankName: reg.bankName,
            bankAccount: reg.bankAccount,
            bankHolder: reg.bankHolder,
            chairName: reg.chairName,
            treasurerName: reg.treasurerName,
            skDocumentUrl: reg.skDocumentUrl,
            isVerified: true,
            isActive: true,
          },
        });

        await tx.user.create({
          data: {
            name: `${reg.chairName} (Ketua ${reg.shortName})`,
            email: reg.chairEmail,
            nim: reg.chairNim,
            passwordHash: hashPassword(chairTempPass),
            role: "AUDITOR",
            organizationId: org.id,
            mfaEnabled: true,
            mfaSecretEnc: encryptField(chairSecret),
          },
        });

        await tx.user.create({
          data: {
            name: `${reg.treasurerName} (Bendahara ${reg.shortName})`,
            email: reg.treasurerEmail,
            nim: reg.treasurerNim,
            passwordHash: hashPassword(treasurerTempPass),
            role: "TREASURER",
            organizationId: org.id,
            mfaEnabled: true,
            mfaSecretEnc: encryptField(treasurerSecret),
          },
        });

        await tx.ukmRegistration.update({
          where: { id },
          data: {
            status: "APPROVED",
            reviewedById: actor.id,
            reviewedAt: new Date(),
            approvedOrgId: org.id,
          },
        });

        return org;
      });

      const [chairQrDataUrl, treasurerQrDataUrl] = await Promise.all([
        QRCode.toDataURL(buildOtpAuthUri(reg.chairEmail, chairSecret), {
          width: 180,
          margin: 1,
        }),
        QRCode.toDataURL(buildOtpAuthUri(reg.treasurerEmail, treasurerSecret), {
          width: 180,
          margin: 1,
        }),
      ]);

      await writeAuditLog({
        actor,
        action: "APPROVE_UKM_REGISTRATION",
        entityType: "ORGANIZATION",
        entityId: created.slug,
        metadata: {
          registrationCode: reg.registrationCode,
          ukmName: created.name,
          chairEmail: reg.chairEmail,
          treasurerEmail: reg.treasurerEmail,
        },
      });

      return NextResponse.json({
        ok: true,
        status: "APPROVED",
        organization: {
          id: created.id,
          name: created.name,
          shortName: created.shortName,
        },
        credentials: {
          chair: {
            name: reg.chairName,
            email: reg.chairEmail,
            tempPassword: chairTempPass,
            totpSecret: chairSecret,
            qrDataUrl: chairQrDataUrl,
            role: "AUDITOR (Ketua / Checker UKM)",
          },
          treasurer: {
            name: reg.treasurerName,
            email: reg.treasurerEmail,
            tempPassword: treasurerTempPass,
            totpSecret: treasurerSecret,
            qrDataUrl: treasurerQrDataUrl,
            role: "TREASURER (Bendahara / Maker UKM)",
          },
        },
      });
    }

    return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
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
            : "Gagal memproses pendaftaran UKM.",
      },
      { status: code }
    );
  }
}
