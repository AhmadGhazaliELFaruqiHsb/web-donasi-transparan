# Peduli Kampus — Platform Donasi Transparan Multi-UKM

Platform donasi digital terbuka untuk **Organisasi Mahasiswa / Multi-UKM Kampus** dan masyarakat umum dengan **Buku Kas Publik Real-Time berantai hash SHA-256**, isolasi akses per UKM (*Multi-Tenant RBAC*), verifikasi **Maker-Checker**, autentikasi **2FA TOTP**, dan **LPJ Resmi Siap Cetak PDF**.

---

## Fitur Utama

### 1. Transparansi Dana Masuk & Keluar Real-Time (`/transparansi`)
- Ringkasan total dana masuk, dana tersalurkan, dan sisa saldo terkini secara otomatis.
- Filter per **UKM / Ormawa**, per **Program Donasi**, jenis mutasi (`Masuk` / `Keluar`), serta pencarian teks.
- Setiap dana keluar wajib melampirkan **bukti nota/kwitansi** yang bisa langsung dibuka publik.
- **Buku Kas *Append-Only* + Rantai Hash SHA-256:** Riwayat transaksi tidak bisa dihapus diam-diam; siapa saja bisa menekan tombol **"Verifikasi Ulang Hash Sekarang"** untuk memastikan keutuhan seluruh catatan.
- Ekspor laporan **CSV/Excel** (terlindung dari *CSV Formula Injection*) dan **Laporan Pertanggungjawaban (LPJ) Resmi Siap Cetak PDF (`/transparansi/lpj`)** per UKM maupun gabungan lengkap dengan **QR Audit SHA-256**.

### 2. Mendukung 3 Jalur Donasi Terpadu
- **Payment Gateway Otomatis (Midtrans — QRIS, Virtual Account, e-Wallet):** Verifikasi otomatis via *webhook* bertanda tangan kriptografi **HMAC-SHA512** + *idempotency guard* (dilengkapi simulator sandbox lokal untuk uji coba).
- **Transfer Rekening Resmi UKM / QRIS Statis + Upload Bukti:** Validasi keaslian file (*magic bytes*) dan verifikasi 2 lapis (*Bendahara &rarr; Ketua UKM*).
- **Donasi Offline / Tunai Kampus:** Pencatatan kotak donasi/acara fisik oleh Bendahara beserta berita acara & persetujuan Ketua UKM.

### 3. Arsitektur Multi-UKM Terisolasi & Pendaftaran UKM (`/daftar-ukm`)
- Setiap UKM mendaftar lewat `/daftar-ukm` dengan mengunggah **SK Kepengurusan Aktif**, **KTM Ketua**, **KTM Bendahara** (NIM, email, dan No. WA wajib berbeda), serta **Buku Tabungan rekening resmi UKM**.
- Dokumen verifikasi (`priv_*`) terkunci privat khusus **Super Admin Kemahasiswaan**.
- Setelah disetujui Super Admin, sistem otomatis menerbitkan akun **Ketua (`AUDITOR`)** dan **Bendahara (`TREASURER`)** lengkap dengan **QR 2FA TOTP terpisah**.
- **Isolasi Ketat per UKM (*Anti-IDOR*):** Ketua & Bendahara UKM hanya bisa mengelola maksimal **1 program aktif milik UKM-nya sendiri** dan diblokir (`403 Forbidden`) jika mencoba mengakses program UKM lain.

### 4. Keamanan Standar Internasional
- **PCI-DSS:** Website tidak pernah menyimpan nomor kartu/PIN; pembayaran diserahkan ke Payment Gateway resmi.
- **OWASP Top 10:** Security Headers (`CSP`, `HSTS`, `X-Frame-Options: DENY`, `nosniff`), ORM *parameterized queries* anti SQL Injection, validasi **Zod**, *Rate Limiting*, *Honeypot Trap* + dukungan **Cloudflare Turnstile**.
- **Autentikasi & Privasi (ISO 27001 / UU PDP):** Hashing password **Scrypt**, wajib **2FA TOTP (RFC 6238)**, enkripsi kontak donatur **AES-256-GCM**, opsi **Donasi Anonim (Hamba Allah)**, serta **Audit Log Keamanan** (aksi gagal/diblokir ditandai warna merah).

---

## Struktur Folder

```text
├── docs/                           # Panduan deployment & hardening keamanan
├── prisma/                         # Skema database lokal (SQLite) & produksi (PostgreSQL) + seed
├── scripts/                        # Uji keamanan otomatis (test-security.mjs) & launcher preview
├── storage/uploads/                # Penyimpanan file bukti & berkas privat (di luar public/)
└── src/
    ├── app/
    │   ├── (public)/               # Beranda, Program, Transparansi, LPJ, Cek Donasi, Daftar UKM, Tentang
    │   ├── admin/                  # Login 2FA & Dashboard Multi-UKM Maker-Checker
    │   └── api/                    # Public API, Midtrans Webhook, Files Guard, Admin RBAC, Health Check
    ├── components/                 # layout/, public/, admin/
    ├── lib/                        # db/, security/, notifications/, validators/, utils/
    └── types/                      # Tipe TypeScript
```

---

## Cara Menjalankan di Lokal

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Buka `http://localhost:3000`. Untuk menjalankan 17 uji keamanan otomatis:

```bash
npm run test:security
```

## Dokumentasi Terstruktur (`docs/`)

- [Indeks Seluruh Dokumentasi](docs/README.md)
- [01 — Rangkuman Perjalanan & Percakapan Proyek (Awal s.d. Deploy Live)](docs/01-RANGKUMAN-PERCAKAPAN-PROYEK.md)
- [02 — Spesifikasi Teknis, Arsitektur, Database & Keamanan](docs/02-SPESIFIKASI-TEKNIS-DAN-ARSITEKTUR.md)
- [03 — Panduan Lengkap Fitur, Alur Kerja Multi-UKM & Akun Demo](docs/03-PANDUAN-FITUR-DAN-ALUR-KERJA.md)
- [Peta Struktur Folder & Arsitektur Kode](docs/STRUKTUR_PROYEK.md)
- [Panduan Deploy Produksi & Hardening Keamanan](docs/DEPLOYMENT_SECURITY.md)

**Website Live Permanen (24/7):** https://peduli-kampus-donasi.netlify.app
