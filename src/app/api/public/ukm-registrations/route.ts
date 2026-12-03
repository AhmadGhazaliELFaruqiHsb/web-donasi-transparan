import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getClientIp, writeAuditLog } from "@/lib/security/auth";
import { encryptField } from "@/lib/security/crypto";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { saveValidatedUpload } from "@/lib/security/upload";
import { ukmRegistrationSchema } from "@/lib/validators/schemas";

export async function POST(request: NextRequest) {
  try {
    const ip = await getClientIp();
    const rate = checkRateLimit(`ukm-reg:${ip}`, 5, 30 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak pengajuan pendaftaran UKM. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const form = await request.formData();

    // Anti-bot Honeypot
    const hp = String(form.get("websiteUrl") ?? "");
    if (hp.trim().length > 0) {
      await writeAuditLog({
        actorName: "Bot Pendaftaran",
        actorRole: "BOT_BLOCKED",
        action: "BLOCKED_HONEYPOT_UKM_REGISTRATION",
        entityType: "SECURITY",
        entityId: ip,
      });
      return NextResponse.json(
        { error: "Permintaan ditolak oleh sistem anti-spam." },
        { status: 400 }
      );
    }

    const turnstile = await verifyTurnstileToken(
      String(form.get("turnstileToken") ?? ""),
      ip
    );
    if (!turnstile.ok) {
      return NextResponse.json(
        { error: turnstile.error || "Verifikasi anti-bot gagal." },
        { status: 400 }
      );
    }

    const parsed = ukmRegistrationSchema.safeParse({
      ukmName: String(form.get("ukmName") ?? ""),
      shortName: String(form.get("shortName") ?? ""),
      facultyOrLevel: String(form.get("facultyOrLevel") ?? ""),
      officialEmail: String(form.get("officialEmail") ?? ""),
      socialMedia: String(form.get("socialMedia") ?? ""),
      secretariatAddress: String(form.get("secretariatAddress") ?? ""),
      chairName: String(form.get("chairName") ?? ""),
      chairNim: String(form.get("chairNim") ?? ""),
      chairEmail: String(form.get("chairEmail") ?? ""),
      chairPhone: String(form.get("chairPhone") ?? ""),
      treasurerName: String(form.get("treasurerName") ?? ""),
      treasurerNim: String(form.get("treasurerNim") ?? ""),
      treasurerEmail: String(form.get("treasurerEmail") ?? ""),
      treasurerPhone: String(form.get("treasurerPhone") ?? ""),
      bankName: String(form.get("bankName") ?? ""),
      bankAccount: String(form.get("bankAccount") ?? ""),
      bankHolder: String(form.get("bankHolder") ?? ""),
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Data pendaftaran UKM tidak lengkap.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;

    // Pastikan email Ketua & Bendahara belum dipakai akun lain
    const existingUsers = await prisma.user.findMany({
      where: {
        email: {
          in: [d.chairEmail.toLowerCase(), d.treasurerEmail.toLowerCase()],
        },
      },
      select: { email: true },
    });
    if (existingUsers.length > 0) {
      return NextResponse.json(
        {
          error: `Email ${existingUsers[0].email} sudah terdaftar pada akun pengelola lain. Gunakan email unik per pengurus.`,
        },
        { status: 409 }
      );
    }

    const skDoc = form.get("skDocument");
    const chairKtm = form.get("chairKtm");
    const treasurerKtm = form.get("treasurerKtm");
    const bankBook = form.get("bankBook");
    const mandateLetter = form.get("mandateLetter");

    if (!(skDoc instanceof File) || skDoc.size === 0) {
      return NextResponse.json(
        { error: "SK Kepengurusan UKM Aktif wajib diunggah (PDF/JPG/PNG)." },
        { status: 400 }
      );
    }
    if (!(chairKtm instanceof File) || chairKtm.size === 0) {
      return NextResponse.json(
        { error: "Foto KTM Ketua UKM wajib diunggah." },
        { status: 400 }
      );
    }
    if (!(treasurerKtm instanceof File) || treasurerKtm.size === 0) {
      return NextResponse.json(
        { error: "Foto KTM Bendahara UKM wajib diunggah." },
        { status: 400 }
      );
    }
    if (!(bankBook instanceof File) || bankBook.size === 0) {
      return NextResponse.json(
        {
          error:
            "Foto halaman depan Buku Tabungan / e-Statement rekening resmi UKM wajib diunggah.",
        },
        { status: 400 }
      );
    }

    // Semua dokumen verifikasi disimpan sebagai file PRIVAT (hanya Super Admin yang dapat membuka)
    const [savedSk, savedChairKtm, savedTreasKtm, savedBankBook] =
      await Promise.all([
        saveValidatedUpload(skDoc, { privateDoc: true }),
        saveValidatedUpload(chairKtm, { privateDoc: true }),
        saveValidatedUpload(treasurerKtm, { privateDoc: true }),
        saveValidatedUpload(bankBook, { privateDoc: true }),
      ]);

    let mandateLetterUrl: string | null = null;
    if (mandateLetter instanceof File && mandateLetter.size > 0) {
      const savedMandate = await saveValidatedUpload(mandateLetter, {
        privateDoc: true,
      });
      mandateLetterUrl = savedMandate.url;
    }

    const registrationCode = `UKM-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const created = await prisma.ukmRegistration.create({
      data: {
        registrationCode,
        ukmName: d.ukmName,
        shortName: d.shortName,
        facultyOrLevel: d.facultyOrLevel,
        officialEmail: d.officialEmail.toLowerCase(),
        socialMedia: d.socialMedia || null,
        secretariatAddress: d.secretariatAddress,
        chairName: d.chairName,
        chairNim: d.chairNim,
        chairEmail: d.chairEmail.toLowerCase(),
        chairPhoneEnc: encryptField(d.chairPhone),
        chairKtmUrl: savedChairKtm.url,
        treasurerName: d.treasurerName,
        treasurerNim: d.treasurerNim,
        treasurerEmail: d.treasurerEmail.toLowerCase(),
        treasurerPhoneEnc: encryptField(d.treasurerPhone),
        treasurerKtmUrl: savedTreasKtm.url,
        skDocumentUrl: savedSk.url,
        mandateLetterUrl,
        bankName: d.bankName,
        bankAccount: d.bankAccount,
        bankHolder: d.bankHolder,
        bankBookUrl: savedBankBook.url,
        status: "PENDING_REVIEW",
      },
    });

    await writeAuditLog({
      actorName: `${d.shortName} (Pendaftar)`,
      actorRole: "UKM_APPLICANT",
      action: "SUBMIT_UKM_REGISTRATION",
      entityType: "UKM_REGISTRATION",
      entityId: created.registrationCode,
      metadata: {
        ukmName: d.ukmName,
        chairEmail: d.chairEmail.toLowerCase(),
        treasurerEmail: d.treasurerEmail.toLowerCase(),
      },
    });

    return NextResponse.json(
      {
        registration: {
          registrationCode: created.registrationCode,
          ukmName: created.ukmName,
          status: created.status,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal mengirim pendaftaran UKM.",
      },
      { status: 400 }
    );
  }
}
