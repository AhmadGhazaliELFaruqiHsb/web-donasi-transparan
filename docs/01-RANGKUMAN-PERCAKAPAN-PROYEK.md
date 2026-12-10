# Rangkuman Perjalanan & Percakapan Proyek — Peduli Kampus

Dokumen ini merangkum seluruh perjalanan perancangan, pembangunan, evaluasi, peningkatan keamanan, kolaborasi, hingga deployment permanen **24/7** website donasi transparan **Peduli Kampus** dari awal sampai akhir.

---

## Ringkasan Eksekutif

- **Nama Platform:** Peduli Kampus — Platform Donasi Transparan Multi-UKM Kampus
- **Tujuan Utama:** Memberikan mahasiswa, UKM/Ormawa, dan masyarakat luas transparansi penuh aliran dana donasi (masuk & keluar) secara real-time dengan standar keamanan data internasional.
- **Status Akhir:** **Live Permanen 24/7** di **https://peduli-kampus-donasi.netlify.app** dengan **Netlify Database (PostgreSQL)**, **Netlify Blobs**, dan **17/17 uji keamanan otomatis lulus**.
- **Repository GitHub:** **https://github.com/AhmadGhazaliELFaruqiHsb/web-donasi-transparan** (kolaborator terdaftar: `Garnie104`).

---

## Kronologi Lengkap Tahap demi Tahap

### Fase 1 — Konsep Awal & Standar Keamanan Internasional
- **Diskusi Awal:** Membedah kebutuhan utama membangun website donasi agar bisa diakses semua orang, aman dari peretas, dan transparan bagi mahasiswa & masyarakat.
- **Keputusan Desain:**
  - Pengelola utama: **Organisasi Mahasiswa / Kampus (BEM, UKM, Panitia)**.
  - Jalur donasi: **3 jalur sekaligus** — Payment Gateway otomatis (Midtrans: QRIS, Virtual Account, e-Wallet), Transfer Bank/QRIS statis + upload bukti manual, dan pencatatan donasi offline/tunai kampus.
  - Tech stack: **Next.js 15 (TypeScript Fullstack) + Tailwind CSS v4 + Prisma ORM + PostgreSQL**.
  - Disusun dokumen cetak biru spesifikasi & arsitektur sebelum menulis kode.

### Fase 2 — Pembangunan Fondasi & MVP Fullstack (Tahap 1–6)
- **Struktur Folder Rapi:** Menata proyek secara modular (`src/app/(public)`, `src/app/admin`, `src/app/api`, `src/components/`, `src/lib/security/`, `src/lib/db/`, `prisma/`, `storage/`, `docs/`, `scripts/`).
- **Modul Keamanan Inti:**
  - Password hashing **Scrypt** & enkripsi PII (kontak donatur, secret 2FA) menggunakan **AES-256-GCM**.
  - Implementasi murni **2FA TOTP (RFC 6238)** untuk Google Authenticator / Authy.
  - Verifikasi webhook Midtrans **HMAC-SHA512** + *idempotency guard* + validasi nominal.
  - Validasi upload file berbasis **Magic Bytes** (JPG, PNG, WebP, PDF maks. 5 MB) + anti *path traversal*.
  - *Sliding-window Rate Limiting* anti *brute-force* + *Security Headers* OWASP (`CSP`, `HSTS`, `X-Frame-Options: DENY`, `nosniff`, `Permissions-Policy`).
- **Buku Kas Publik *Append-Only*:** Setiap mutasi masuk/keluar terikat **SHA-256 Hash Chaining** dengan tombol *"Verifikasi Ulang Hash Sekarang"* untuk publik.
- **Panel Pengelola *Maker-Checker*:** Pemisahan peran Bendahara (*Maker*), Auditor/Ketua (*Checker*), dan Super Admin dengan pemblokiran otomatis terhadap *self-approval*.
- **Pengujian Pertama:** Lolos `next build` (26 route) dan seluruh smoke test keamanan, lalu dijalankan lokal di `http://localhost:3000`.

### Fase 3 — Peningkatan Operasional & Keamanan Lanjutan
- **Manajemen Pengelola & Onboarding 2FA:** Tab khusus Super Admin untuk menambah akun Bendahara/Auditor baru lengkap dengan pembuatan **QR Google Authenticator** otomatis, serta fitur nonaktifkan akun dengan *instant session revocation*.
- **Koreksi Buku Kas Resmi (*Append-Only* `ADJUSTMENT`):** Auditor/Super Admin dapat mencatat koreksi akuntansi terbuka tanpa menghapus riwayat lama, tetap menjaga saldo tidak negatif dan rantai hash SHA-256 tetap utuh.
- **Kuitansi Digital Ber-QR Code (`/cek-donasi`):** Pelacak donasi dilengkapi QR verifikasi otomatis, auto-lookup dari parameter `?code=`, dan tombol cetak PDF.
- **Proteksi Anti-Bot:** Penambahan *invisible honeypot trap* pada form donasi + modul verifikasi **Cloudflare Turnstile** siap pakai untuk produksi.

### Fase 4 — Penyempurnaan Visual & Generator LPJ Resmi Kampus
- **Cover Visual Program (`CampaignBanner`):** Banner visual tematik per kategori pada setiap kartu program dan halaman detail.
- **Linimasa Penyaluran & Dinding Doa Donatur:** Halaman `/program/[slug]` diperkaya dengan linimasa realisasi penyaluran beserta pengesah & nota, serta dinding doa/dukungan donatur.
- **Laporan Pertanggungjawaban (LPJ) Resmi (`/transparansi/lpj`):** Format dokumen LPJ siap cetak A4/PDF lengkap dengan kop organisasi, neraca per jalur & kategori, rekap saldo per program, rincian nota penyaluran, kolom tanda tangan Bendahara & Auditor, dan **QR Audit SHA-256**.

### Fase 5 — Pengaturan Dinamis, Midtrans Snap Asli & Cloud-Ready Bundle
- **Pengaturan Organisasi Dinamis (`/admin`):** Super Admin dapat mengganti nama organisasi, rekening resmi, kontak, dan nama penandatangan LPJ langsung dari UI (tersinkron otomatis ke Footer, Tentang, Form Donasi, dan LPJ).
- **Kelola Status Program:** Fitur mengubah status program (`ACTIVE` / `PAUSED` / `COMPLETED`).
- **Klien Midtrans Snap API Asli:** Otomatis membuat sesi checkout Midtrans Snap saat `MIDTRANS_SERVER_KEY` real dimasukkan, sementara tetap mendukung simulator sandbox lokal saat uji coba.
- **Cloud-Ready Bundle:** Adaptor penyimpanan cloud, modul pengiriman **Email Kuitansi Otomatis (Resend API)**, endpoint **`/api/health`**, dan skrip uji keamanan **`scripts/test-security.mjs`** (`npm run test:security`).
- **Pratinjau Publik Sementara:** Sempat dibuka lewat Cloudflare Quick Tunnel agar teman-teman bisa langsung menguji versi pengembangan.

### Fase 6 — Evaluasi UX Audit Log & Upgrade Arsitektur ke Multi-UKM
- **Klarifikasi Alur Transparansi Publik:** Membahas perbedaan alur donasi publik langsung vs peran pengelola, serta contoh skenario lengkap mahasiswa berdonasi dan respon akun Bendahara, Ketua, dan Super Admin.
- **Audit Log Berwarna Merah untuk Aksi Gagal:** Menambahkan pewarnaan status jelas di tab Audit Log Keamanan (merah + ikon peringatan + sorotan baris untuk seluruh aksi gagal/diblokir/ditolak, hijau untuk sukses/disetujui, kuning untuk verifikasi/perubahan).
- **Arsitektur Multi-UKM Terisolasi (*Organization-Scoped RBAC*):**
  - Menambah tabel `Organization` (UKM) dan `UkmRegistration` (pengajuan UKM baru), serta mengikat `User` dan `Campaign` ke `organizationId`.
  - Menerapkan *Anti-IDOR Guard* (`assertOrgAccess`) sehingga Bendahara & Ketua UKM **hanya bisa mengakses 1 program aktif milik UKM-nya sendiri** dan diblokir (`403 Forbidden`) + tercatat merah (`BLOCKED_CROSS_UKM_ACCESS`) jika mencoba mengganggu UKM lain.
  - Membangun halaman publik **`/daftar-ukm`** dengan validasi 4 berkas privat (SK Kepengurusan, KTM Ketua, KTM Bendahara dengan validasi NIM/Email/WA wajib berbeda, dan Buku Tabungan rekening resmi UKM).
  - Mengunci berkas privat berawalan `priv_*` di `/api/files/[filename]` agar hanya dapat dibuka **Super Admin** (`403` untuk selain Super Admin).
  - Membangun tab **Verifikasi UKM** untuk Super Admin yang otomatis menerbitkan akun **Ketua + Bendahara + 2 kartu QR 2FA terpisah** saat disetujui.
  - Menambahkan filter **per-UKM** di `/transparansi`, ekspor CSV, dan **LPJ Resmi per-UKM** di `/transparansi/lpj`, serta rekening transfer otomatis mengikuti UKM pemilik program.

### Fase 7 — Publikasi GitHub, Kolaborator & Bukti Settlement Digital QRIS
- **Upload ke GitHub:** Inisialisasi Git bersih (`.env`, `dev.db`, dan dokumen privat dilindungi `.gitignore`), push ke repository publik **https://github.com/AhmadGhazaliELFaruqiHsb/web-donasi-transparan**.
- **Kolaborator Tim:** Mengirim undangan kolaborator akses *Write* kepada akun GitHub **`Garnie104`**.
- **Evaluasi Bukti QRIS Otomatis:** Menjawab kekhawatiran *"takut di web ditekan sudah masuk padahal belum"* dengan menambahkan:
  - **Verifikasi 2 Arah (*Server-to-Server Re-Check*):** Backend menanya balik langsung ke API Status Midtrans sebelum mengesahkan `settlement`.
  - **Slip Bukti Settlement Digital Otomatis (`gateway-receipt.ts`):** Setiap transaksi QRIS/VA sukses otomatis dibuatkan dokumen slip settlement & tombol **`Bukti Gateway`** yang bisa diklik publik di `/transparansi`.
  - **Tampilan QR Code QRIS:** Menampilkan gambar QR Code QRIS langsung di Form Donasi saat donatur memilih pembayaran QRIS.

### Fase 8 — Deploy Permanen 24/7 ke Netlify (Cloud Production)
- **Pemilihan Hosting:** Memilih **Netlify + Netlify Database (PostgreSQL) + Netlify Blobs** untuk Next.js 15 + Prisma agar website online permanen 24/7 meskipun laptop mati.
- **Adaptasi Cloud Serverless:**
  - Memasang `@netlify/database` & `@netlify/blobs`, membuat `netlify.toml`, menambahkan `.netlify/` ke `.gitignore`, dan beralih ke `prisma/schema.prisma` PostgreSQL (`binaryTargets = ["native", "rhel-openssl-3.0.x"]`).
  - Menghasilkan migrasi SQL PostgreSQL otomatis di `netlify/database/migrations/20261210150000_init_multi_ukm.sql` (bebas BOM).
  - Membuat `src/lib/db/bootstrap.ts` agar database cloud baru otomatis terisi 3 UKM contoh, 7 akun demo 2FA, 7 mutasi SHA-256, dan berkas contoh di Netlify Blobs saat pertama diakses.
  - Membuat proyek **`peduli-kampus-donasi`**, membuka akses publik (`requiresSSOTeamLogin: false`), dan menyimpan 6 *Environment Variables* produksi (termasuk kunci enkripsi acak 256-bit baru).
- **Troubleshooting & Verifikasi Akhir:**
  - Deploy pertama berhasil mem-provision Netlify DB & migrasi, namun uji live mendeteksi `504 Inactivity Timeout` pada halaman SSR yang memanggil `getOrgSettings()` karena `getStore({ consistency: "strong" })` melakukan retry panjang pada key kosong di dalam patched `fetch` Next.js 15.
  - Memperbaiki `settings.ts` & `upload.ts` dengan `getStore(name)` standar + *timeout guard* 2,5 detik + *in-memory cache* 30 detik, lalu push ke GitHub (`b86a541`) dan redeploy.
  - **Hasil Akhir:** **17/17 pengujian keamanan & kesehatan otomatis LULUS 100%** langsung pada URL produksi permanen **https://peduli-kampus-donasi.netlify.app**.

### Fase 9 — Audit UX Publik (Open Collective), Sinkronisasi Simulasi & Otonomi Kas UKM *(11 Desember 2026)*
- **Perombakan UI Publik & Admin Bergaya Open Collective (`0b6f001`, `485825d`, `b5c61c3`):** Mengubah tampilan terang bersih (`#F7F8FA`, aksen biru kobalt), menghapus istilah kriptografi/keamanan dari teks utama agar ramah masyarakat umum, memperbaiki zona waktu server menjadi `Asia/Jakarta` (WIB), mengganti `Hamba Allah` menjadi `Anonim` + wajib isi nama, menyediakan scroll mandiri form donasi & fitur salin kode/`localStorage`, menyatukan dropdown + QR URL langsung pada LPJ, serta merapikan perbedaan tombol `Tanda Terima`, `Bukti Setor`, dan `Lihat Nota`.
- **Pembatasan Kewenangan `SUPER_ADMIN`:** Mengunci persetujuan & pencatatan kas harian UKM agar eksklusif dilakukan oleh **Bendahara** dan **Ketua** UKM masing-masing, sementara **Super Admin** fokus sebagai penjaga gerbang legalitas UKM baru, manajemen akun/2FA, pengaturan platform, dan pengawasan Audit Log global.
- **Panduan Sinkronisasi Lengkap Tim & AI Agent:** Rincian file, kontrak hak akses, dan aturan kerja pasca-commit `4651568` dicatat lengkap pada [`04-CATATAN-PERUBAHAN-UI-OPEN-COLLECTIVE.md`](./04-CATATAN-PERUBAHAN-UI-OPEN-COLLECTIVE.md).
