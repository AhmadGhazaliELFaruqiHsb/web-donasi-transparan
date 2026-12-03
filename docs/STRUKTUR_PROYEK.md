# Struktur Folder & Arsitektur Kode

Proyek **Peduli Kampus** disusun secara modular berdasarkan tanggung jawab (*Separation of Concerns*) agar mudah dikembangkan bersama tim:

```text
web-donasi-transparan/
├── docs/                                    # Dokumentasi resmi proyek
│   ├── ALUR_KERJA_DAN_FITUR.md              # Penjelasan alur kerja end-to-end & daftar fitur
│   ├── DEPLOYMENT_SECURITY.md               # Panduan deploy PostgreSQL, Midtrans Live & Cloudflare WAF
│   └── STRUKTUR_PROYEK.md                   # Peta struktur folder ini
│
├── prisma/                                  # Lapisan skema database & data awal
│   ├── schema.prisma                        # Skema pengembangan lokal (SQLite)
│   ├── schema.postgresql.prisma             # Skema produksi (PostgreSQL Supabase / Neon)
│   └── seed.ts                              # Data awal: 3 UKM, 7 akun demo, mutasi & 1 pendaftaran UKM
│
├── scripts/                                 # Utilitas pengujian & pratinjau
│   ├── test-security.mjs                    # 17 uji keamanan otomatis (headers, HMAC, RBAC, priv doc, bot)
│   └── start-preview.ps1                    # Peluncur server lokal + Cloudflare Quick Tunnel (Windows)
│
├── storage/                                 # Penyimpanan file di luar public/ (anti eksekusi langsung)
│   └── uploads/                             # Bukti nota publik & dokumen privat (priv_*)
│
└── src/
    ├── types/                               # Kontrak tipe TypeScript global
    │   └── index.ts
    │
    ├── lib/                                 # Logika inti backend & keamanan
    │   ├── db/
    │   │   ├── prisma.ts                    # Singleton Prisma Client
    │   │   ├── ledger.ts                    # Mesin Buku Kas Append-Only + SHA-256 Hash Chain
    │   │   └── settings.ts                  # Pengaturan profil platform dinamis
    │   ├── security/
    │   │   ├── auth.ts                      # Sesi cookie HttpOnly, RBAC, Anti-IDOR assertOrgAccess, Audit Log
    │   │   ├── crypto.ts                    # Scrypt password hash, AES-256-GCM PII encryption, SHA-256
    │   │   ├── totp.ts                      # Implementasi murni 2FA TOTP RFC-6238
    │   │   ├── midtrans.ts                  # Verifikasi HMAC-SHA512 & klien Midtrans Snap API
    │   │   ├── upload.ts                    # Validasi Magic Bytes, priv_*, adaptor Supabase Cloud Storage
    │   │   ├── rate-limit.ts                # Sliding-window rate limiter anti brute-force
    │   │   └── turnstile.ts                 # Verifikasi anti-bot Cloudflare Turnstile
    │   ├── notifications/
    │   │   └── email.ts                     # Pengirim kuitansi donasi otomatis via Resend API
    │   ├── validators/
    │   │   └── schemas.ts                   # Skema validasi ketat Zod untuk seluruh input
    │   └── utils/
    │       └── format.ts                    # Format Rupiah, Tanggal ID, Anti-CSV-Injection
    │
    ├── components/                          # Komponen UI terpisah per domain
    │   ├── layout/                          # Navbar & Footer
    │   ├── public/                          # CampaignBanner, CampaignCard, DonationForm, DonationLookup,
    │   │                                    # TransparencyExplorer, LpjToolbar, ProofModal, UkmRegistrationForm
    │   └── admin/                           # LoginForm (2FA), AdminDashboard, AdminSecurityTabs,
    │                                        # UkmVerificationPanel, OrgSettingsPanel
    │
    └── app/                                 # Next.js App Router (Halaman & REST API)
        ├── (public)/                        # Portal publik: /, /program/[slug], /transparansi,
        │                                    # /transparansi/lpj, /cek-donasi, /daftar-ukm, /tentang
        ├── admin/                           # Panel pengelola: /admin, /admin/login
        └── api/
            ├── public/                      # campaigns, ledger, verify, export, donations, lookup, ukm-registrations
            ├── webhooks/midtrans/           # Webhook HMAC-SHA512 + sandbox simulator
            ├── files/[filename]/            # Akses bukti aman (priv_* khusus Super Admin)
            ├── health/                      # Health check database, hash chain & integrasi
            └── admin/                       # auth, donations, disbursements, campaigns, ledger/adjustment,
                                             # ukm-registrations, users, settings, audit-logs
```
