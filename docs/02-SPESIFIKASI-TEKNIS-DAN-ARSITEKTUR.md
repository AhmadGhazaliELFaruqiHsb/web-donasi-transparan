# Spesifikasi Teknis & Arsitektur — Peduli Kampus (Multi-UKM)

Dokumen ini memuat spesifikasi teknis lengkap sistem **Peduli Kampus** sebagaimana berjalan di produksi (**https://peduli-kampus-donasi.netlify.app**).

---

## 1. Stack Teknologi & Infrastruktur

| Lapisan | Teknologi | Peran Teknis |
| :--- | :--- | :--- |
| **Framework Fullstack** | **Next.js 15.5 (App Router, TypeScript)** | SSR, Server Components, REST API Route Handlers, optimasi produksi via OpenNext (`@netlify/plugin-nextjs`). |
| **UI & Styling** | **React 19 + Tailwind CSS v4 + Lucide React** | Desain responsif mobile/desktop, `tabular-nums` untuk presisi angka akuntansi, mode cetak A4 `@media print`. |
| **Database Produksi** | **Netlify Database (PostgreSQL Managed)** | Transaksional penuh (*ACID compliant*), migrasi otomatis via `netlify/database/migrations/*.sql`, koneksi via `NETLIFY_DB_URL`. |
| **ORM & Validasi** | **Prisma ORM v6.19 + Zod v3** | *Parameterized queries* anti SQL Injection, tipe ketat TypeScript, validasi skema input di seluruh endpoint. |
| **Penyimpanan Berkas** | **Netlify Blobs** (+ adaptor Supabase Storage & Local Disk) | Menyimpan bukti transfer, nota penyaluran, slip settlement QRIS, berkas privat `priv_*`, dan profil organisasi secara persisten. |
| **Payment Gateway** | **Midtrans Snap API + Webhook HMAC-SHA512** | Mendukung QRIS Dinamis, VA BSI, VA BCA, e-Wallet; verifikasi 2 arah (*Server-to-Server Status Re-Check*) + simulator sandbox lokal. |
| **QR & Notifikasi** | **`qrcode` + Resend Email API** | Generator QR 2FA TOTP, QR Kuitansi Digital, QR Audit LPJ, QR Pembayaran QRIS, serta email kuitansi otomatis (opsional). |
| **Hosting & Edge** | **Netlify Production (HTTPS / HSTS)** | Deployment permanen 24/7, akses publik terbuka, *serverless functions*, dan *edge caching*. |

---

## 2. Diagram Arsitektur Sistem

```mermaid
flowchart TD
    Public["Mahasiswa / Masyarakat / Donatur"] --> Edge["Netlify Edge CDN (HTTPS / TLS / Security Headers)"]
    Admin["Pengelola UKM & Super Admin (Login + 2FA TOTP)"] --> Edge

    Edge --> App["Next.js 15 App Router (SSR Pages + API Route Handlers)"]

    App -->|"Snap Transaction & Status Re-Check"| PG["Midtrans Payment Gateway (PCI-DSS)"]
    PG -->|"Signed Webhook (HMAC-SHA512)"| App

    App -->|"Prisma ORM (Parameterized SQL)"| DB[("Netlify Database (PostgreSQL)")]
    App -->|"Private Gate /api/files/[filename]"| Blobs[("Netlify Blobs (Nota, Slip QRIS, Berkas priv_*)")]
    App -.->|"Opsional: Kuitansi Email"| Mail["Resend Transactional Email"]
```

---

## 3. Skema Database PostgreSQL (9 Tabel Inti)

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : "memiliki_pengurus"
    ORGANIZATION ||--o{ CAMPAIGN : "mengelola_program"
    ORGANIZATION ||--o{ UKM_REGISTRATION : "berasal_dari"
    USER ||--o{ SESSION : "sesi_login"
    USER ||--o{ DONATION : "verifikasi_atau_approve"
    USER ||--o{ DISBURSEMENT : "ajukan_atau_approve"
    USER ||--o{ AUDIT_LOG : "merekam_aktivitas"
    CAMPAIGN ||--o{ DONATION : "menerima"
    CAMPAIGN ||--o{ DISBURSEMENT : "menyalurkan"
    CAMPAIGN ||--o{ LEDGER_ENTRY : "mencatat_buku_kas"

    ORGANIZATION {
        string id PK
        string slug UK
        string name
        string shortName
        string bankName
        string bankAccount
        string bankHolder
        string chairName
        string treasurerName
        boolean isVerified
        boolean isActive
    }

    UKM_REGISTRATION {
        string id PK
        string registrationCode UK
        string ukmName
        string chairName
        string chairNim
        string chairEmail
        string chairPhoneEnc
        string chairKtmUrl
        string treasurerName
        string treasurerNim
        string treasurerEmail
        string treasurerPhoneEnc
        string treasurerKtmUrl
        string skDocumentUrl
        string bankBookUrl
        string status
    }

    USER {
        string id PK
        string email UK
        string nim
        string passwordHash
        string role
        string organizationId FK
        boolean mfaEnabled
        string mfaSecretEnc
        boolean isActive
    }

    CAMPAIGN {
        string id PK
        string organizationId FK
        string slug UK
        string title
        string category
        bigint targetAmount
        string status
    }

    DONATION {
        string id PK
        string campaignId FK
        string referenceCode UK
        string donorDisplayName
        boolean isAnonymous
        string donorContactEnc
        bigint amount
        string channel
        string paymentMethod
        string gatewayOrderId UK
        string proofUrl
        string status
    }

    DISBURSEMENT {
        string id PK
        string campaignId FK
        string referenceCode UK
        string category
        string recipientName
        bigint amount
        string receiptUrl
        string docPhotoUrl
        string status
        string createdById FK
        string approvedById FK
    }

    LEDGER_ENTRY {
        int seqId PK
        string campaignId FK
        string entryType
        string refType
        string referenceCode
        bigint amount
        bigint balanceAfter
        bigint campaignBalanceAfter
        string prevHash
        string entryHash UK
        datetime recordedAt
    }

    AUDIT_LOG {
        int id PK
        string actorId FK
        string actorName
        string actorRole
        string action
        string entityType
        string entityId
        string ipAddress
        datetime createdAt
    }
```

### Penjelasan Integritas Buku Kas (*Append-Only Hash Chain*)
- Setiap baris baru pada `LedgerEntry` ditulis dalam transaksi atomik (`prisma.$transaction`) dan menghitung:
  `entryHash = SHA256(prevHash | campaignId | entryType | refType | refId | referenceCode | amount | balanceAfter | campaignBalanceAfter | recordedAtIso)`
- Saldo program dicegah agar tidak pernah negatif (`campaignBalanceAfter < 0n` ditolak).
- Tidak ada endpoint `DELETE` atau `UPDATE` untuk baris `LedgerEntry`; koreksi akuntansi hanya dapat dilakukan dengan menambah entri baru bertipe `ADJUSTMENT`.

---

## 4. Spesifikasi Keamanan Standar Internasional

### A. Standar Pembayaran (PCI-DSS)
1. **Zero Sensitive Payment Data Storage:** Website tidak pernah menerima atau menyimpan nomor kartu debit/kredit, CVV, maupun PIN.
2. **Validasi Webhook Kriptografi (`HMAC-SHA512`):** Memverifikasi `signature_key = SHA512(order_id + status_code + gross_amount + ServerKey)` secara *timing-safe* (`crypto.timingSafeEqual`).
3. **Verifikasi 2 Arah (*Server-to-Server Re-Check*):** Saat kunci live/real aktif, server menanya balik `GET /v2/{order_id}/status` langsung ke Midtrans untuk memastikan status `settlement` dan kecocokan nominal.
4. **Idempotency Guard:** Mencegah pencatatan ganda jika webhook dikirim lebih dari sekali.

### B. Perlindungan Aplikasi Web (OWASP Top 10 / ASVS)
1. **HTTP Security Headers (`next.config.ts`):**
   - `Content-Security-Policy` (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`)
   - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
   - `X-Frame-Options: DENY`
   - `X-Content-Type-Options: nosniff`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`
   - `poweredByHeader: false`
2. **Anti-SQL Injection & Validasi Ketat:** 100% kueri melalui Prisma ORM (*parameterized queries*) + validasi input menggunakan **Zod**.
3. **Anti-IDOR & Isolasi Multi-UKM (`assertOrgAccess`):** Setiap aksi pada program/donasi/penyaluran memeriksa `targetOrganizationId === user.organizationId`. Percobaan lintas UKM ditolak `403 Forbidden` dan dicatat merah (`BLOCKED_CROSS_UKM_ACCESS`) di Audit Log.
4. **Keamanan File Upload (`upload.ts` & `/api/files/[filename]`):**
   - Pemeriksaan **Magic Bytes** asli (bukan hanya ekstensi/MIME browser) — hanya izinkan JPG, PNG, WebP, dan PDF maks. 5 MB.
   - Penamaan file acak UUID + validasi regex ketat anti *path traversal* (`../`).
   - File SVG disajikan dengan `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox`.
   - File dokumen verifikasi UKM berawalan `priv_*` (SK, KTM, Buku Tabungan) **diblokir `403`** untuk siapa pun kecuali sesi `SUPER_ADMIN`.
5. **Anti-Bot & Anti-Brute-Force:** *Sliding-window Rate Limiting* (login admin, donasi publik, pendaftaran UKM), *invisible honeypot field* (`websiteUrl`), dan dukungan siap pakai **Cloudflare Turnstile**.
6. **Anti-CSV Formula Injection:** Seluruh sel CSV yang diawali `=`, `+`, `-`, `@`, `\t`, atau `\r` dinetralisasi sebelum ekspor.

### C. Autentikasi, Sesi & Privasi Data (ISO 27001 / GDPR / UU PDP)
1. **Password Hashing:** Node.js native **Scrypt** (`N=32768, r=8, p=1`, salt acak 16 byte, key 64 byte, `timingSafeEqual`).
2. **Wajib 2FA TOTP (RFC 6238):** Kode 6 digit berbasis HMAC-SHA1 periode 30 detik (±1 step toleransi waktu), kompatibel dengan Google Authenticator, Authy, 1Password, Microsoft Authenticator.
3. **Sesi Cookie Aman:** Token acak 256-bit disimpan sebagai hash SHA-256 di tabel `Session`, cookie `HttpOnly`, `Secure` (produksi), `SameSite=Strict`, masa berlaku 8 jam, serta *instant session revocation* saat akun dinonaktifkan.
4. **Enkripsi Data Pribadi (PII):** Kontak donatur, nomor WhatsApp pengurus, dan secret 2FA dienkripsi menggunakan **AES-256-GCM** (IV acak 12 byte + Auth Tag 16 byte) dan tidak pernah diekspos ke endpoint publik.

---

## 5. Katalog Endpoint API

### Publik & Webhook
- `GET /api/health` — Cek kesehatan database, validitas rantai hash SHA-256, dan status integrasi.
- `GET /api/public/campaigns` — Daftar program donasi aktif beserta agregasi saldo per UKM.
- `GET /api/public/ledger` — Mutasi Buku Kas Publik (filter `organizationId`, `campaignId`, `entryType`, `search`).
- `GET /api/public/ledger/verify` — Verifikasi kriptografi seluruh rantai hash SHA-256 Buku Kas secara live.
- `GET /api/public/ledger/export` — Unduh laporan CSV aman (UTF-8 BOM, anti formula injection).
- `POST /api/public/donations` — Kirim donasi jalur Payment Gateway (otomatis + QRIS) atau Transfer Manual (+ upload bukti).
- `GET /api/public/donations/lookup?code=...` — Lacak status donasi & buat QR Kuitansi Digital.
- `POST /api/public/ukm-registrations` — Pengajuan pendaftaran UKM baru + 4 berkas privat (`SK`, `KTM Ketua`, `KTM Bendahara`, `Buku Tabungan`).
- `GET /api/public/settings` — Profil organisasi platform.
- `POST /api/webhooks/midtrans` — Penerima notifikasi resmi Midtrans (verifikasi HMAC-SHA512 + Server-to-Server + generator Slip Settlement).
- `POST /api/webhooks/midtrans/simulate` — Simulator webhook sandbox (diblokir `403` jika `MIDTRANS_MODE=production`).
- `GET /api/files/[filename]` — Penampil berkas tervalidasi (file `priv_*` terkunci khusus `SUPER_ADMIN`).

### Panel Pengelola (`/api/admin/*` — Wajib Sesi 2FA + RBAC)
- `POST /api/admin/auth/login`, `POST /api/admin/auth/logout`, `GET /api/admin/auth/me`, `GET /api/admin/auth/2fa-demo`
- `GET/POST /api/admin/donations` & `POST /api/admin/donations/[id]/action` (Verifikasi Tahap 1, Approve ke Buku Kas, Tolak — terisolasi per UKM + anti *self-approval*).
- `GET/POST /api/admin/disbursements` & `POST /api/admin/disbursements/[id]/action` (Ajukan & Setujui Penyaluran + Nota — terisolasi per UKM + anti *self-approval*).
- `GET/POST/PATCH /api/admin/campaigns` (Daftar program UKM, buat maks. 1 program `ACTIVE` per UKM, ubah status).
- `POST /api/admin/ledger/adjustment` (Koreksi Buku Kas *append-only* khusus Ketua/Auditor UKM & Super Admin).
- `GET /api/admin/ukm-registrations` & `POST /api/admin/ukm-registrations/[id]/review` (Verifikasi SK/KTM & aktivasi UKM + 2 akun terpisah khusus Super Admin).
- `GET/POST/PATCH /api/admin/users` (Manajemen pengelola + QR 2FA + *instant session revocation* khusus Super Admin).
- `GET/PUT /api/admin/settings` (Pengaturan profil platform dinamis khusus Super Admin).
- `GET /api/admin/audit-logs` (Riwayat aktivitas sistem & keamanan terisolasi per UKM / global untuk Super Admin).

---

## 6. Variabel Environment Utama

| Variabel | Sifat | Fungsi |
| :--- | :--- | :--- |
| `NETLIFY_DB_URL` / `DATABASE_URL` | Server-only | URL koneksi PostgreSQL (otomatis diisi Netlify Database di produksi). |
| `APP_ENCRYPTION_KEY` | Server-only (64-hex) | Kunci enkripsi AES-256-GCM untuk PII & secret 2FA. |
| `SESSION_SECRET` | Server-only (64-hex) | Kunci pengaman sesi pengelola. |
| `MIDTRANS_MODE` | Server-only | `sandbox` (uji coba) atau `production` (uang riil). |
| `MIDTRANS_SERVER_KEY` | Server-only | Server Key Midtrans untuk Snap API, HMAC-SHA512, dan Server-to-Server status check. |
| `ALLOW_DEMO_2FA_HELPER` | Server-only (Opsional) | Set `true` khusus mode demo; **WAJIB dihapus** saat operasional uang riil. |
| `NEXT_PUBLIC_APP_URL` | Publik | URL utama aplikasi (`https://peduli-kampus-donasi.netlify.app`). |
| `TURNSTILE_SECRET_KEY` | Server-only (Opsional) | Mengaktifkan verifikasi anti-bot Cloudflare Turnstile penuh. |
| `RESEND_API_KEY` & `EMAIL_FROM` | Server-only (Opsional) | Mengaktifkan pengiriman email kuitansi otomatis ke donatur. |
