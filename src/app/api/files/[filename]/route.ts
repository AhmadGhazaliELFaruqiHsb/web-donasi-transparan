import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/security/auth";
import {
  getContentTypeForExt,
  isPrivateStoredFilename,
  isValidStoredFilename,
  readStoredUpload,
} from "@/lib/security/upload";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;

  if (!isValidStoredFilename(filename)) {
    return NextResponse.json(
      { error: "Nama file tidak valid." },
      { status: 400 }
    );
  }

  // Berkas privat (SK Kepengurusan, KTM Ketua/Bendahara, Buku Tabungan) HANYA boleh dibuka Super Admin
  if (isPrivateStoredFilename(filename)) {
    const user = await getCurrentUser();
    if (!user || user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        {
          error:
            "Dokumen verifikasi privat (SK/KTM/Rekening) hanya dapat diakses oleh Super Admin Kampus.",
        },
        { status: 403 }
      );
    }
  }

  try {
    const fileBuf = await readStoredUpload(filename);
    const contentType = getContentTypeForExt(filename);
    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": isPrivateStoredFilename(filename)
        ? "no-store"
        : "private, max-age=3600",
    };

    if (filename.toLowerCase().endsWith(".svg")) {
      headers["Content-Security-Policy"] =
        "default-src 'none'; style-src 'unsafe-inline'; sandbox";
    }

    return new NextResponse(new Uint8Array(fileBuf), { status: 200, headers });
  } catch {
    return NextResponse.json(
      { error: "Dokumen bukti tidak ditemukan." },
      { status: 404 }
    );
  }
}
