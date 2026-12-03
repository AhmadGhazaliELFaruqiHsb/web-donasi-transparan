import { z } from "zod";

export const publicDonationSchema = z.object({
  campaignId: z.string().min(1, "Program donasi wajib dipilih"),
  donorName: z
    .string()
    .trim()
    .max(80, "Nama maksimal 80 karakter")
    .optional()
    .default(""),
  isAnonymous: z.boolean().default(false),
  donorContact: z
    .string()
    .trim()
    .max(120, "Kontak terlalu panjang")
    .optional()
    .default(""),
  message: z
    .string()
    .trim()
    .max(240, "Doa/pesan maksimal 240 karakter")
    .optional()
    .default(""),
  amount: z
    .number()
    .int("Nominal harus bilangan bulat")
    .min(10_000, "Minimal donasi Rp 10.000")
    .max(1_000_000_000, "Nominal melebihi batas transaksi"),
  channel: z.enum(["GATEWAY", "MANUAL_TRANSFER"]),
  paymentMethod: z.enum([
    "QRIS",
    "VA_BSI",
    "VA_BCA",
    "EWALLET",
    "TRANSFER_MANUAL",
    "QRIS_STATIS",
  ]),
});

export const offlineDonationSchema = z.object({
  campaignId: z.string().min(1, "Program wajib dipilih"),
  donorDisplayName: z
    .string()
    .trim()
    .min(2, "Sumber/nama donatur minimal 2 karakter")
    .max(100),
  amount: z
    .number()
    .int()
    .min(1_000, "Minimal Rp 1.000")
    .max(1_000_000_000),
  message: z.string().trim().max(240).optional().default(""),
});

export const disbursementSchema = z.object({
  campaignId: z.string().min(1, "Program wajib dipilih"),
  category: z.enum([
    "Beasiswa & UKT",
    "Logistik & Bantuan Langsung",
    "Medis & Kesehatan",
    "Pendidikan & Fasilitas",
    "Operasional Penyaluran",
  ]),
  recipientName: z
    .string()
    .trim()
    .min(3, "Nama penerima/vendor minimal 3 karakter")
    .max(120),
  description: z
    .string()
    .trim()
    .min(10, "Deskripsi penggunaan dana minimal 10 karakter")
    .max(600),
  amount: z
    .number()
    .int()
    .min(10_000, "Minimal nominal penyaluran Rp 10.000")
    .max(1_000_000_000),
});

export const campaignCreateSchema = z.object({
  organizationId: z.string().optional(),
  title: z.string().trim().min(5, "Judul minimal 5 karakter").max(120),
  category: z.enum([
    "Beasiswa Mahasiswa",
    "Bencana Alam",
    "Sosial & Kesehatan",
    "Pendidikan",
  ]),
  location: z.string().trim().min(3).max(80),
  summary: z.string().trim().min(15).max(240),
  description: z.string().trim().min(20).max(3000),
  targetAmount: z.number().int().min(100_000).max(50_000_000_000),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
  totpCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Kode 2FA harus 6 digit angka"),
});

export const approvalActionSchema = z.object({
  action: z.enum(["VERIFY_STAGE_1", "APPROVE", "REJECT"]),
  reason: z.string().trim().max(240).optional().default(""),
});

export const midtransWebhookSchema = z.object({
  order_id: z.string().min(3),
  status_code: z.string().min(1),
  gross_amount: z.string().min(1),
  signature_key: z.string().min(32),
  transaction_status: z.string().min(1),
  payment_type: z.string().optional(),
  fraud_status: z.string().optional(),
});

export const adminUserCreateSchema = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 karakter").max(80),
  email: z.string().trim().email("Format email tidak valid"),
  nim: z.string().trim().max(30).optional().default(""),
  password: z
    .string()
    .min(10, "Password pengelola minimal 10 karakter")
    .regex(/[A-Z]/, "Password harus mengandung huruf besar")
    .regex(/[0-9]/, "Password harus mengandung angka")
    .regex(/[^A-Za-z0-9]/, "Password harus mengandung simbol"),
  role: z.enum(["TREASURER", "AUDITOR", "SUPER_ADMIN"]),
  organizationId: z.string().nullable().optional(),
});

export const adminUserToggleSchema = z.object({
  userId: z.string().min(1),
  isActive: z.boolean(),
});

export const ledgerAdjustmentSchema = z.object({
  campaignId: z.string().min(1, "Program wajib dipilih"),
  amount: z
    .number()
    .int("Nominal koreksi harus bilangan bulat")
    .refine((v) => v !== 0, "Nominal koreksi tidak boleh 0"),
  reason: z
    .string()
    .trim()
    .min(12, "Alasan koreksi wajib jelas (minimal 12 karakter)")
    .max(300),
});

export const campaignStatusUpdateSchema = z.object({
  campaignId: z.string().min(1),
  status: z.enum(["ACTIVE", "PAUSED", "COMPLETED"]),
});

export const orgSettingsSchema = z.object({
  orgName: z.string().trim().min(3, "Nama organisasi minimal 3 karakter").max(120),
  orgSubtitle: z.string().trim().min(3).max(120),
  bankName: z.string().trim().min(2).max(80),
  bankAccount: z.string().trim().min(5).max(50),
  bankHolder: z.string().trim().min(3).max(100),
  treasurerSignerName: z.string().trim().min(2).max(80),
  treasurerSignerTitle: z.string().trim().min(2).max(80),
  auditorSignerName: z.string().trim().min(2).max(80),
  auditorSignerTitle: z.string().trim().min(2).max(80),
  contactEmail: z.string().trim().email("Email kontak tidak valid"),
  contactAddress: z.string().trim().min(5).max(200),
});

export const ukmRegistrationSchema = z
  .object({
    ukmName: z.string().trim().min(4, "Nama resmi UKM minimal 4 karakter").max(120),
    shortName: z.string().trim().min(2, "Singkatan UKM minimal 2 karakter").max(40),
    facultyOrLevel: z.string().trim().min(3, "Tingkat / Fakultas wajib diisi").max(80),
    officialEmail: z.string().trim().email("Email resmi UKM tidak valid"),
    socialMedia: z.string().trim().max(100).optional().default(""),
    secretariatAddress: z.string().trim().min(5, "Alamat sekretariat kampus wajib diisi").max(180),
    chairName: z.string().trim().min(3, "Nama lengkap Ketua UKM wajib diisi").max(80),
    chairNim: z.string().trim().min(5, "NIM Ketua UKM wajib diisi").max(30),
    chairEmail: z.string().trim().email("Email Ketua UKM tidak valid"),
    chairPhone: z.string().trim().min(9, "No. WhatsApp Ketua minimal 9 digit").max(20),
    treasurerName: z.string().trim().min(3, "Nama lengkap Bendahara UKM wajib diisi").max(80),
    treasurerNim: z.string().trim().min(5, "NIM Bendahara UKM wajib diisi").max(30),
    treasurerEmail: z.string().trim().email("Email Bendahara UKM tidak valid"),
    treasurerPhone: z.string().trim().min(9, "No. WhatsApp Bendahara minimal 9 digit").max(20),
    bankName: z.string().trim().min(2, "Nama bank resmi UKM wajib diisi").max(80),
    bankAccount: z.string().trim().min(6, "Nomor rekening UKM wajib diisi").max(40),
    bankHolder: z.string().trim().min(3, "Atas nama rekening wajib diisi").max(100),
  })
  .superRefine((data, ctx) => {
    if (data.chairEmail.toLowerCase() === data.treasurerEmail.toLowerCase()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Email Ketua dan Bendahara wajib berbeda (prinsip Maker-Checker).",
      });
    }
    if (data.chairNim.toLowerCase() === data.treasurerNim.toLowerCase()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "NIM Ketua dan Bendahara wajib berbeda (tidak boleh 1 orang).",
      });
    }
    if (data.chairPhone.replace(/\D/g, "") === data.treasurerPhone.replace(/\D/g, "")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nomor WhatsApp Ketua dan Bendahara wajib berbeda.",
      });
    }
  });
