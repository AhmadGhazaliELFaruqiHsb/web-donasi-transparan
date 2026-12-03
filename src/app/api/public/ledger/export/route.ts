import { NextRequest, NextResponse } from "next/server";
import { getPublicLedger } from "@/lib/db/ledger";
import { escapeCsvCell } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get("organizationId") ?? "ALL";
    const campaignId = searchParams.get("campaignId") ?? "ALL";
    const entryType = searchParams.get("entryType") ?? "ALL";

    const entries = await getPublicLedger({
      organizationId,
      campaignId,
      entryType,
    });

    const headers = [
      "No Urut",
      "Tanggal (ISO)",
      "Kode Referensi",
      "Jenis",
      "UKM Pengelola",
      "Program",
      "Keterangan",
      "Donatur / Penerima",
      "Kanal / Kategori",
      "Nominal (IDR)",
      "Saldo Total Setelah Transaksi (IDR)",
      "SHA-256 Entry Hash",
    ];

    const lines = [headers.map(escapeCsvCell).join(",")];
    for (const e of entries) {
      lines.push(
        [
          e.seqId,
          e.recordedAt,
          e.referenceCode,
          e.entryType,
          e.organizationShortName,
          e.campaignTitle,
          e.title,
          e.actorDisplay,
          e.channelOrCategory,
          e.entryType === "OUT" ? -e.amount : e.amount,
          e.balanceAfter,
          e.entryHash,
        ]
          .map(escapeCsvCell)
          .join(",")
      );
    }

    // UTF-8 BOM agar Excel di Windows membaca karakter Indonesia dengan benar
    const csvContent = "\uFEFF" + lines.join("\r\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="laporan-transparansi-peduli-kampus-${new Date().toISOString().slice(0, 10)}.csv"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("GET /api/public/ledger/export error:", err);
    return NextResponse.json(
      { error: "Gagal mengekspor laporan CSV." },
      { status: 500 }
    );
  }
}
