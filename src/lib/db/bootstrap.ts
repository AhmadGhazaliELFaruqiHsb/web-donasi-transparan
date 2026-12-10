import { prisma } from "@/lib/db/prisma";
import { appendLedgerEntryTx } from "@/lib/db/ledger";
import { encryptField, hashPassword } from "@/lib/security/crypto";
import { writeStoredBuffer } from "@/lib/security/upload";

const DEMO_SECRETS = {
  bemTreasurer: "JBSWY3DPEHPK3PXP",
  bemChair: "KRSXG5CTMVRXEZLU",
  ksrTreasurer: "NBSWY3DPFQQHO33S",
  ksrChair: "ONXW2ZJAMRQXIYJ2",
  risetTreasurer: "ORSXG5A5MFZSA33N",
  risetChair: "PFXW24TBORUWC3TB",
  superAdmin: "MFRGGZDFMZTWQ2LK",
};

function makeDocSvg(params: {
  banner: string;
  bannerColor?: string;
  title: string;
  refCode: string;
  date: string;
  subject: string;
  highlight: string;
  note: string;
  badge: string;
}): string {
  const color = params.bannerColor || "#0f766e";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="440" viewBox="0 0 720 440">
  <rect width="720" height="440" rx="16" fill="#f8fafc"/>
  <rect x="24" y="24" width="672" height="392" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
  <rect x="24" y="24" width="672" height="72" rx="12" fill="${color}"/>
  <text x="52" y="64" fill="#ffffff" font-family="Segoe UI, Arial, sans-serif" font-size="20" font-weight="700">${params.banner}</text>
  <text x="52" y="132" fill="#0f172a" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="700">${params.title}</text>
  <text x="52" y="164" fill="#475569" font-family="Segoe UI, Arial, sans-serif" font-size="14">Referensi: ${params.refCode}   |   Tanggal: ${params.date}</text>
  <line x1="52" y1="184" x2="668" y2="184" stroke="#e2e8f0" stroke-width="1.5"/>
  <text x="52" y="218" fill="#334155" font-family="Segoe UI, Arial, sans-serif" font-size="15">${params.subject}</text>
  <text x="52" y="252" fill="${color}" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700">${params.highlight}</text>
  <text x="52" y="290" fill="#475569" font-family="Segoe UI, Arial, sans-serif" font-size="14">${params.note}</text>
  <rect x="52" y="324" width="280" height="58" rx="8" fill="#ecfdf5" stroke="#10b981"/>
  <text x="70" y="350" fill="#065f46" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700">${params.badge}</text>
  <text x="70" y="370" fill="#047857" font-family="Segoe UI, Arial, sans-serif" font-size="12">Peduli Kampus Multi-UKM Verified</text>
  <text x="450" y="362" fill="#64748b" font-family="Segoe UI, Arial, sans-serif" font-size="12">Dokumen contoh (Demo)</text>
</svg>`;
}

async function seedSampleDocs() {
  const files: Record<string, string> = {
    "11111111-1111-4111-8111-111111111101.svg": makeDocSvg({
      banner: "BUKTI PENYALURAN RESMI — BEM UNIVERSITAS",
      title: "Bukti Transfer Pembayaran UKT 5 Mahasiswa Terdampak",
      refCode: "OUT-2026-UKT001",
      date: "18 Nov 2026",
      subject: "Penerima: Bagian Keuangan Universitas (5 Mahasiswa Penerima)",
      highlight: "Nominal: Rp 12.500.000",
      note: "Penyaluran tahap 1 bantuan keringanan UKT semester berjalan.",
      badge: "TERVERIFIKASI MAKER-CHECKER BEM",
    }),
    "11111111-1111-4111-8111-111111111102.svg": makeDocSvg({
      banner: "KWITANSI LOGISTIK — UKM KSR PMI KAMPUS",
      bannerColor: "#b45309",
      title: "Kwitansi Pembelian 150 Paket Sembako &amp; Obat Banjir",
      refCode: "OUT-2026-LOG002",
      date: "24 Nov 2026",
      subject: "Vendor: Koperasi Logistik Kampus &amp; Apotek Mitra",
      highlight: "Nominal: Rp 9.750.000",
      note: "150 paket sembako, selimut, air bersih, dan P3K posko warga.",
      badge: "TERVERIFIKASI MAKER-CHECKER KSR PMI",
    }),
    "11111111-1111-4111-8111-111111111103.svg": makeDocSvg({
      banner: "BERITA ACARA KOTAK DONASI — UKM KSR PMI",
      bannerColor: "#b45309",
      title: "Berita Acara Penerimaan Kotak Donasi Fisik Kampus",
      refCode: "DON-2026-OFF001",
      date: "21 Nov 2026",
      subject: "Sumber: Relawan KSR Gerbang Utara &amp; Fakultas Teknik",
      highlight: "Nominal: Rp 4.350.000",
      note: "Dihitung 2 saksi dan disetor ke rekening resmi Mandiri UKM KSR PMI.",
      badge: "DONASI OFFLINE TERVERIFIKASI",
    }),
    "11111111-1111-4111-8111-111111111104.svg": makeDocSvg({
      banner: "BUKTI TRANSFER DONATUR — BEM UNIVERSITAS",
      title: "Bukti Transfer Manual Donatur Alumni 2019",
      refCode: "DON-2026-MAN009",
      date: "01 Des 2026",
      subject: "Tujuan: Rekening Resmi BEM Universitas (BSI 7234-5678-90)",
      highlight: "Nominal: Rp 1.500.000",
      note: "Menunggu verifikasi Bendahara BEM &amp; persetujuan Ketua BEM.",
      badge: "ANTREAN VERIFIKASI BEM",
    }),
    "11111111-1111-4111-8111-111111111105.svg": makeDocSvg({
      banner: "PENGAJUAN NOTA — UKM PENALARAN &amp; RISET",
      bannerColor: "#1d4ed8",
      title: "Pengajuan Nota Buku &amp; Alat Tulis Rumah Baca Desa Binaan",
      refCode: "OUT-2026-EDU003",
      date: "02 Des 2026",
      subject: "Penerima: Toko Buku Cendekia &amp; Desa Binaan Mekarsari",
      highlight: "Nominal: Rp 3.200.000",
      note: "Menunggu persetujuan Ketua UKM Penalaran &amp; Riset.",
      badge: "MENUNGGU PERSETUJUAN KETUA UKM",
    }),
    "priv_22222222-2222-4222-8222-222222222201.svg": makeDocSvg({
      banner: "DOKUMEN PRIVAT: SK KEPENGURUSAN UKM MAPALA",
      bannerColor: "#334155",
      title: "SK Rektor No. 412/WR3/KM/2026 — UKM Mapala Rimba Kampus",
      refCode: "REG-UKM-MAPALA",
      date: "10 Sep 2026",
      subject: "Ketua: Fajar Nugroho (22051041) | Bendahara: Sinta Dewi (23051088)",
      highlight: "Masa Bakti 2026/2027 — Sah &amp; Berlaku",
      note: "Ditandatangani Wakil Rektor III Bidang Kemahasiswaan.",
      badge: "BERKAS PRIVAT — HANYA SUPER ADMIN",
    }),
    "priv_22222222-2222-4222-8222-222222222202.svg": makeDocSvg({
      banner: "DOKUMEN PRIVAT: KTM KETUA UKM",
      bannerColor: "#334155",
      title: "Kartu Tanda Mahasiswa — Fajar Nugroho (Ketua Mapala)",
      refCode: "NIM-22051041",
      date: "Aktif 2026/2027",
      subject: "Fakultas Kehutanan &amp; Lingkungan — Status Mahasiswa Aktif",
      highlight: "NIM: 22051041",
      note: "Digunakan khusus validasi identitas pengajuan akun Checker UKM.",
      badge: "PRIVAT — TIDAK TAMPIL DI PUBLIK",
    }),
    "priv_22222222-2222-4222-8222-222222222203.svg": makeDocSvg({
      banner: "DOKUMEN PRIVAT: KTM BENDAHARA UKM",
      bannerColor: "#334155",
      title: "Kartu Tanda Mahasiswa — Sinta Dewi (Bendahara Mapala)",
      refCode: "NIM-23051088",
      date: "Aktif 2026/2027",
      subject: "Fakultas Ekonomi &amp; Bisnis — Status Mahasiswa Aktif",
      highlight: "NIM: 23051088",
      note: "Digunakan khusus validasi identitas pengajuan akun Maker UKM.",
      badge: "PRIVAT — TIDAK TAMPIL DI PUBLIK",
    }),
    "priv_22222222-2222-4222-8222-222222222204.svg": makeDocSvg({
      banner: "DOKUMEN PRIVAT: BUKU TABUNGAN REKENING UKM",
      bannerColor: "#334155",
      title: "Halaman Depan Buku Tabungan Bank Syariah Indonesia",
      refCode: "BSI-7788-9900-11",
      date: "Terverifikasi",
      subject: "Atas Nama: UKM Mapala Rimba Kampus (Rekening Organisasi)",
      highlight: "No. Rekening: 7788-9900-11",
      note: "Rekening khusus lembaga untuk penerimaan dana sosial &amp; konservasi.",
      badge: "PRIVAT — HANYA SUPER ADMIN",
    }),
  };

  await Promise.all(
    Object.entries(files).map(([name, svg]) =>
      writeStoredBuffer(name, Buffer.from(svg, "utf8"), "image/svg+xml")
    )
  );
}

let bootstrapPromise: Promise<void> | null = null;
let bootstrapped = false;

/**
 * Idempotent auto-bootstrap untuk database cloud baru (Netlify Database PostgreSQL).
 * Hanya berjalan sekali saat tabel Organization masih kosong.
 */
export async function ensureBootstrapped(): Promise<void> {
  if (bootstrapped) return;
  if (bootstrapPromise) return bootstrapPromise;

  bootstrapPromise = (async () => {
    try {
      const existing = await prisma.organization.count();
      if (existing > 0) {
        bootstrapped = true;
        return;
      }

      await seedSampleDocs();

      const orgBem = await prisma.organization.create({
        data: {
          slug: "bem-universitas",
          name: "BEM Universitas — Aliansi Solidaritas",
          shortName: "BEM Universitas",
          facultyOrLevel: "Tingkat Universitas",
          officialEmail: "bem@kampus.ac.id",
          socialMedia: "@bem.kampus.resmi",
          secretariatAddress: "Gedung PKM Lt. 2 Ruang 201",
          bankName: "Bank Syariah Indonesia (BSI)",
          bankAccount: "7234-5678-90",
          bankHolder: "BEM Universitas (Rekening Resmi)",
          chairName: "Dimas Pratama",
          treasurerName: "Rina Oktaviani",
          isVerified: true,
        },
      });

      const orgKsr = await prisma.organization.create({
        data: {
          slug: "ukm-ksr-pmi",
          name: "UKM Korps Sukarela (KSR) PMI Kampus",
          shortName: "UKM KSR PMI",
          facultyOrLevel: "UKM Kemanusiaan — Universitas",
          officialEmail: "ksr.pmi@kampus.ac.id",
          socialMedia: "@ksrpmi.kampus",
          secretariatAddress: "Gedung PKM Lt. 1 Ruang 105",
          bankName: "Bank Mandiri",
          bankAccount: "130-00-8877665-4",
          bankHolder: "UKM KSR PMI Unit Kampus",
          chairName: "Bagas Prakoso",
          treasurerName: "Nadia Kartika",
          isVerified: true,
        },
      });

      const orgRiset = await prisma.organization.create({
        data: {
          slug: "ukm-penalaran-riset",
          name: "UKM Penalaran & Riset Mahasiswa",
          shortName: "UKM Penalaran & Riset",
          facultyOrLevel: "UKM Keilmuan — Universitas",
          officialEmail: "riset@kampus.ac.id",
          socialMedia: "@ukmriset.kampus",
          secretariatAddress: "Gedung PKM Lt. 3 Ruang 304",
          bankName: "Bank BRI",
          bankAccount: "0123-01-004567-50-2",
          bankHolder: "UKM Penalaran & Riset Kampus",
          chairName: "Arif Hidayat",
          treasurerName: "Citra Lestari",
          isVerified: true,
        },
      });

      const superAdmin = await prisma.user.create({
        data: {
          name: "Admin Teknis Kemahasiswaan (Super Admin)",
          email: "admin@kampus.ac.id",
          passwordHash: hashPassword("SuperAdmin#2026"),
          role: "SUPER_ADMIN",
          organizationId: null,
          mfaEnabled: true,
          mfaSecretEnc: encryptField(DEMO_SECRETS.superAdmin),
        },
      });

      const bemTreasurer = await prisma.user.create({
        data: {
          name: "Rina Oktaviani (Bendahara BEM)",
          email: "bendahara@kampus.ac.id",
          nim: "23011021",
          passwordHash: hashPassword("Bendahara#2026"),
          role: "TREASURER",
          organizationId: orgBem.id,
          mfaEnabled: true,
          mfaSecretEnc: encryptField(DEMO_SECRETS.bemTreasurer),
        },
      });

      const bemChair = await prisma.user.create({
        data: {
          name: "Dimas Pratama (Ketua / Auditor BEM)",
          email: "auditor@kampus.ac.id",
          nim: "22011004",
          passwordHash: hashPassword("Auditor#2026"),
          role: "AUDITOR",
          organizationId: orgBem.id,
          mfaEnabled: true,
          mfaSecretEnc: encryptField(DEMO_SECRETS.bemChair),
        },
      });

      const ksrTreasurer = await prisma.user.create({
        data: {
          name: "Nadia Kartika (Bendahara UKM KSR PMI)",
          email: "bendahara.ksr@kampus.ac.id",
          nim: "23021044",
          passwordHash: hashPassword("KsrBendahara#2026"),
          role: "TREASURER",
          organizationId: orgKsr.id,
          mfaEnabled: true,
          mfaSecretEnc: encryptField(DEMO_SECRETS.ksrTreasurer),
        },
      });

      const ksrChair = await prisma.user.create({
        data: {
          name: "Bagas Prakoso (Ketua UKM KSR PMI)",
          email: "ketua.ksr@kampus.ac.id",
          nim: "22021011",
          passwordHash: hashPassword("KsrKetua#2026"),
          role: "AUDITOR",
          organizationId: orgKsr.id,
          mfaEnabled: true,
          mfaSecretEnc: encryptField(DEMO_SECRETS.ksrChair),
        },
      });

      const risetTreasurer = await prisma.user.create({
        data: {
          name: "Citra Lestari (Bendahara UKM Riset)",
          email: "bendahara.riset@kampus.ac.id",
          nim: "23031055",
          passwordHash: hashPassword("RisetBendahara#2026"),
          role: "TREASURER",
          organizationId: orgRiset.id,
          mfaEnabled: true,
          mfaSecretEnc: encryptField(DEMO_SECRETS.risetTreasurer),
        },
      });

      const risetChair = await prisma.user.create({
        data: {
          name: "Arif Hidayat (Ketua UKM Riset)",
          email: "ketua.riset@kampus.ac.id",
          nim: "22031009",
          passwordHash: hashPassword("RisetKetua#2026"),
          role: "AUDITOR",
          organizationId: orgRiset.id,
          mfaEnabled: true,
          mfaSecretEnc: encryptField(DEMO_SECRETS.risetChair),
        },
      });

      const campBeasiswa = await prisma.campaign.create({
        data: {
          organizationId: orgBem.id,
          slug: "beasiswa-ukt-mahasiswa-terdampak",
          title: "Bantuan Keringanan UKT Mahasiswa Terdampak Ekonomi",
          category: "Beasiswa Mahasiswa",
          location: "Seluruh Fakultas — Kampus Utama",
          summary:
            "Membantu mahasiswa aktif yang mengalami kendala ekonomi keluarga agar tetap dapat melanjutkan kuliah tanpa cuti terpaksa.",
          description:
            "Program Solidaritas UKT dikelola oleh BEM Universitas. Dana disalurkan langsung ke rekening pembayaran UKT universitas atas nama mahasiswa penerima yang lolos verifikasi berkas ekonomi, sehingga 100% tepat sasaran dan dapat diaudit publik.",
          targetAmount: 50_000_000n,
          status: "ACTIVE",
          startDate: new Date("2026-10-15T08:00:00Z"),
          endDate: new Date("2027-02-28T16:59:00Z"),
        },
      });

      const campBencana = await prisma.campaign.create({
        data: {
          organizationId: orgKsr.id,
          slug: "tanggap-darurat-banjir-desa-sekitar",
          title: "Tanggap Darurat Banjir & Logistik Warga Sekitar Kampus",
          category: "Bencana Alam",
          location: "Kecamatan Sukamaju & 3 Desa Terdampak",
          summary:
            "Pengadaan paket sembako, air bersih, obat-obatan, serta dapur umum relawan KSR PMI untuk warga terdampak banjir.",
          description:
            "Tim Relawan Tanggap Bencana UKM KSR PMI Kampus membuka posko bantuan terpadu. Seluruh penerimaan dana online maupun kotak donasi fisik dicatat terbuka beserta kwitansi belanja logistik dan dokumentasi serah terima di posko.",
          targetAmount: 35_000_000n,
          status: "ACTIVE",
          startDate: new Date("2026-11-05T08:00:00Z"),
          endDate: new Date("2027-01-31T16:59:00Z"),
        },
      });

      const campLiterasi = await prisma.campaign.create({
        data: {
          organizationId: orgRiset.id,
          slug: "rumah-baca-desa-binaan-mahasiswa",
          title: "Pengadaan Buku & Laptop Rumah Baca Desa Binaan",
          category: "Pendidikan",
          location: "Desa Binaan Mekarsari",
          summary:
            "Menyediakan 500 buku pelajaran, alat tulis, dan 3 unit laptop bekas layak pakai untuk kegiatan belajar anak-anak desa binaan.",
          description:
            "Program pengabdian masyarakat UKM Penalaran & Riset untuk meningkatkan literasi digital dan minat baca siswa SD/SMP di desa binaan. Semua nota pembelian buku dan perangkat dipublikasikan di buku kas terbuka.",
          targetAmount: 20_000_000n,
          status: "ACTIVE",
          startDate: new Date("2026-11-10T08:00:00Z"),
          endDate: new Date("2027-03-15T16:59:00Z"),
        },
      });

      await prisma.$transaction(async (tx) => {
        const d1 = await tx.donation.create({
          data: {
            campaignId: campBeasiswa.id,
            referenceCode: "DON-2026-GW001",
            donorDisplayName: "Alumni Angkatan 2018",
            isAnonymous: false,
            donorContactEnc: encryptField("alumni2018@example.com"),
            message: "Semoga adik-adik mahasiswa lancar sampai wisuda!",
            amount: 15_000_000n,
            channel: "GATEWAY",
            paymentMethod: "VA_BSI",
            gatewayOrderId: "ORDER-GW001",
            gatewayStatus: "settlement",
            status: "APPROVED",
            paidAt: new Date("2026-11-12T09:15:00Z"),
            createdAt: new Date("2026-11-12T09:10:00Z"),
          },
        });
        await appendLedgerEntryTx(tx, {
          campaignId: campBeasiswa.id,
          entryType: "IN",
          refType: "DONATION",
          refId: d1.id,
          referenceCode: d1.referenceCode,
          title: "Donasi Masuk via Payment Gateway (VA_BSI)",
          actorDisplay: d1.donorDisplayName,
          channelOrCategory: "Payment Gateway (Otomatis)",
          amount: d1.amount,
          recordedAt: new Date("2026-11-12T09:15:00Z"),
        });

        const d2 = await tx.donation.create({
          data: {
            campaignId: campBeasiswa.id,
            referenceCode: "DON-2026-GW002",
            donorDisplayName: "Hamba Allah (Anonim)",
            isAnonymous: true,
            donorContactEnc: encryptField("rahasia@example.com"),
            message: "Titip untuk mahasiswa yang paling membutuhkan.",
            amount: 7_500_000n,
            channel: "GATEWAY",
            paymentMethod: "QRIS",
            gatewayOrderId: "ORDER-GW002",
            gatewayStatus: "settlement",
            status: "APPROVED",
            paidAt: new Date("2026-11-15T14:22:00Z"),
            createdAt: new Date("2026-11-15T14:20:00Z"),
          },
        });
        await appendLedgerEntryTx(tx, {
          campaignId: campBeasiswa.id,
          entryType: "IN",
          refType: "DONATION",
          refId: d2.id,
          referenceCode: d2.referenceCode,
          title: "Donasi Masuk via Payment Gateway (QRIS)",
          actorDisplay: d2.donorDisplayName,
          channelOrCategory: "Payment Gateway (Otomatis)",
          amount: d2.amount,
          recordedAt: new Date("2026-11-15T14:22:00Z"),
        });

        const out1 = await tx.disbursement.create({
          data: {
            campaignId: campBeasiswa.id,
            referenceCode: "OUT-2026-UKT001",
            category: "Beasiswa & UKT",
            recipientName: "Bagian Keuangan Universitas (5 Mahasiswa)",
            description:
              "Pembayaran bantuan UKT tahap 1 untuk 5 mahasiswa aktif yang lolos verifikasi berkas ekonomi.",
            amount: 12_500_000n,
            receiptUrl: "/api/files/11111111-1111-4111-8111-111111111101.svg",
            status: "APPROVED",
            createdById: bemTreasurer.id,
            approvedById: bemChair.id,
            disbursedAt: new Date("2026-11-18T11:00:00Z"),
            createdAt: new Date("2026-11-18T08:30:00Z"),
          },
        });
        await appendLedgerEntryTx(tx, {
          campaignId: campBeasiswa.id,
          entryType: "OUT",
          refType: "DISBURSEMENT",
          refId: out1.id,
          referenceCode: out1.referenceCode,
          title: "Penyaluran: Pembayaran UKT 5 Mahasiswa Tahap 1",
          actorDisplay: out1.recipientName,
          channelOrCategory: out1.category,
          amount: out1.amount,
          proofUrl: out1.receiptUrl,
          recordedAt: new Date("2026-11-18T11:00:00Z"),
        });

        const d3 = await tx.donation.create({
          data: {
            campaignId: campBencana.id,
            referenceCode: "DON-2026-GW003",
            donorDisplayName: "Paguyuban Dosen Fakultas MIPA",
            isAnonymous: false,
            message: "Lekas pulih untuk warga sekitar kampus.",
            amount: 12_000_000n,
            channel: "GATEWAY",
            paymentMethod: "VA_BCA",
            gatewayOrderId: "ORDER-GW003",
            gatewayStatus: "settlement",
            status: "APPROVED",
            paidAt: new Date("2026-11-20T10:05:00Z"),
            createdAt: new Date("2026-11-20T10:00:00Z"),
          },
        });
        await appendLedgerEntryTx(tx, {
          campaignId: campBencana.id,
          entryType: "IN",
          refType: "DONATION",
          refId: d3.id,
          referenceCode: d3.referenceCode,
          title: "Donasi Masuk via Payment Gateway (VA_BCA)",
          actorDisplay: d3.donorDisplayName,
          channelOrCategory: "Payment Gateway (Otomatis)",
          amount: d3.amount,
          recordedAt: new Date("2026-11-20T10:05:00Z"),
        });

        const d4 = await tx.donation.create({
          data: {
            campaignId: campBencana.id,
            referenceCode: "DON-2026-OFF001",
            donorDisplayName: "Kotak Donasi Gerbang Utara & Fak. Teknik",
            isAnonymous: false,
            message: "Hasil galang dana fisik relawan KSR hari ke-1 s.d ke-3.",
            amount: 4_350_000n,
            channel: "OFFLINE_CASH",
            paymentMethod: "TUNAI_OFFLINE",
            proofUrl: "/api/files/11111111-1111-4111-8111-111111111103.svg",
            status: "APPROVED",
            createdById: ksrTreasurer.id,
            approvedById: ksrChair.id,
            paidAt: new Date("2026-11-21T16:30:00Z"),
            createdAt: new Date("2026-11-21T16:00:00Z"),
          },
        });
        await appendLedgerEntryTx(tx, {
          campaignId: campBencana.id,
          entryType: "IN",
          refType: "DONATION",
          refId: d4.id,
          referenceCode: d4.referenceCode,
          title: "Donasi Offline / Tunai (Berita Acara Terverifikasi)",
          actorDisplay: d4.donorDisplayName,
          channelOrCategory: "Donasi Offline / Tunai",
          amount: d4.amount,
          proofUrl: d4.proofUrl,
          recordedAt: new Date("2026-11-21T16:30:00Z"),
        });

        const out2 = await tx.disbursement.create({
          data: {
            campaignId: campBencana.id,
            referenceCode: "OUT-2026-LOG002",
            category: "Logistik & Bantuan Langsung",
            recipientName: "Koperasi Logistik Kampus & Apotek Mitra",
            description:
              "Pengadaan 150 paket sembako, air bersih, selimut, dan obat-obatan P3K untuk posko banjir Sukamaju.",
            amount: 9_750_000n,
            receiptUrl: "/api/files/11111111-1111-4111-8111-111111111102.svg",
            status: "APPROVED",
            createdById: ksrTreasurer.id,
            approvedById: ksrChair.id,
            disbursedAt: new Date("2026-11-24T13:45:00Z"),
            createdAt: new Date("2026-11-24T10:15:00Z"),
          },
        });
        await appendLedgerEntryTx(tx, {
          campaignId: campBencana.id,
          entryType: "OUT",
          refType: "DISBURSEMENT",
          refId: out2.id,
          referenceCode: out2.referenceCode,
          title: "Penyaluran: 150 Paket Sembako & Obat Posko Banjir",
          actorDisplay: out2.recipientName,
          channelOrCategory: out2.category,
          amount: out2.amount,
          proofUrl: out2.receiptUrl,
          recordedAt: new Date("2026-11-24T13:45:00Z"),
        });

        const d5 = await tx.donation.create({
          data: {
            campaignId: campLiterasi.id,
            referenceCode: "DON-2026-MAN005",
            donorDisplayName: "Komunitas Alumni Riset 2020",
            isAnonymous: false,
            message: "Dukungan untuk adik-adik Desa Mekarsari.",
            amount: 6_500_000n,
            channel: "MANUAL_TRANSFER",
            paymentMethod: "TRANSFER_MANUAL",
            proofUrl: "/api/files/11111111-1111-4111-8111-111111111104.svg",
            status: "APPROVED",
            verifiedById: risetTreasurer.id,
            approvedById: risetChair.id,
            paidAt: new Date("2026-11-26T09:00:00Z"),
            createdAt: new Date("2026-11-26T08:00:00Z"),
          },
        });
        await appendLedgerEntryTx(tx, {
          campaignId: campLiterasi.id,
          entryType: "IN",
          refType: "DONATION",
          refId: d5.id,
          referenceCode: d5.referenceCode,
          title: "Transfer Manual Terverifikasi (BRI UKM Riset)",
          actorDisplay: d5.donorDisplayName,
          channelOrCategory: "Transfer Bank / QRIS Statis",
          amount: d5.amount,
          proofUrl: d5.proofUrl,
          recordedAt: new Date("2026-11-26T09:00:00Z"),
        });
      });

      await prisma.donation.create({
        data: {
          campaignId: campBeasiswa.id,
          referenceCode: "DON-2026-MAN009",
          donorDisplayName: "Komunitas Alumni Informatika 2019",
          isAnonymous: false,
          donorContactEnc: encryptField("if2019@example.com"),
          message: "Semoga bermanfaat untuk bantuan UKT.",
          amount: 1_500_000n,
          channel: "MANUAL_TRANSFER",
          paymentMethod: "TRANSFER_MANUAL",
          proofUrl: "/api/files/11111111-1111-4111-8111-111111111104.svg",
          status: "PENDING_VERIFICATION",
          createdAt: new Date("2026-12-01T10:30:00Z"),
        },
      });

      await prisma.disbursement.create({
        data: {
          campaignId: campLiterasi.id,
          referenceCode: "OUT-2026-EDU003",
          category: "Pendidikan & Fasilitas",
          recipientName: "Toko Buku Cendekia & Desa Mekarsari",
          description:
            "Pengajuan pembelian 200 buku pelajaran, rak buku kayu, dan alat tulis untuk Rumah Baca Desa Binaan.",
          amount: 3_200_000n,
          receiptUrl: "/api/files/11111111-1111-4111-8111-111111111105.svg",
          status: "PENDING_APPROVAL",
          createdById: risetTreasurer.id,
          disbursedAt: new Date("2026-12-02T09:00:00Z"),
        },
      });

      await prisma.ukmRegistration.create({
        data: {
          registrationCode: "UKM-2026-MAPALA01",
          ukmName: "UKM Mapala Rimba Kampus",
          shortName: "UKM Mapala",
          facultyOrLevel: "UKM Pecinta Alam — Tingkat Universitas",
          officialEmail: "mapala@kampus.ac.id",
          socialMedia: "@mapalarimba.kampus",
          secretariatAddress: "Gedung PKM Lt. 1 Ruang 112",
          chairName: "Fajar Nugroho",
          chairNim: "22051041",
          chairEmail: "ketua.mapala@kampus.ac.id",
          chairPhoneEnc: encryptField("081234560011"),
          chairKtmUrl: "/api/files/priv_22222222-2222-4222-8222-222222222202.svg",
          treasurerName: "Sinta Dewi",
          treasurerNim: "23051088",
          treasurerEmail: "bendahara.mapala@kampus.ac.id",
          treasurerPhoneEnc: encryptField("081234560022"),
          treasurerKtmUrl:
            "/api/files/priv_22222222-2222-4222-8222-222222222203.svg",
          skDocumentUrl:
            "/api/files/priv_22222222-2222-4222-8222-222222222201.svg",
          bankName: "Bank Syariah Indonesia (BSI)",
          bankAccount: "7788-9900-11",
          bankHolder: "UKM Mapala Rimba Kampus",
          bankBookUrl:
            "/api/files/priv_22222222-2222-4222-8222-222222222204.svg",
          status: "PENDING_REVIEW",
        },
      });

      await prisma.auditLog.createMany({
        data: [
          {
            actorId: superAdmin.id,
            actorName: superAdmin.name,
            actorRole: superAdmin.role,
            action: "SYSTEM_CLOUD_BOOTSTRAP_INIT",
            entityType: "SYSTEM",
            entityId: "NETLIFY_POSTGRES_INIT",
            ipAddress: "system",
            metadataJson: JSON.stringify({
              organizations: [
                orgBem.shortName,
                orgKsr.shortName,
                orgRiset.shortName,
              ],
            }),
          },
          {
            actorId: bemChair.id,
            actorName: bemChair.name,
            actorRole: bemChair.role,
            action: "APPROVE_DISBURSEMENT",
            entityType: "DISBURSEMENT",
            entityId: "OUT-2026-UKT001",
            ipAddress: "system",
            metadataJson: JSON.stringify({
              org: orgBem.shortName,
              amount: 12500000,
            }),
          },
        ],
      });

      bootstrapped = true;
    } catch (err) {
      bootstrapPromise = null;
      console.error("ensureBootstrapped error:", err);
      throw err;
    }
  })();

  return bootstrapPromise;
}
