# Catatan Perubahan UI/UX Publik (Gaya Open Collective)

**Tanggal:** 11 Desember 2026  
**Target Deploy:** Netlify (`https://peduli-kampus-donasi.netlify.app`) via branch `main`  
**Cakupan:** Perombakan antarmuka publik (`src/app/layout.tsx`, `src/app/globals.css`, `src/components/layout/*`, `src/app/(public)/*`, `src/components/public/*`) agar mudah dipahami dan digunakan oleh khalayak umum tanpa menonjolkan istilah teknis/keamanan siber.

---

## 1. Tujuan & Prinsip Desain

1. **Mengadopsi Gaya Open Collective:**
   - Latar belakang lembut (`#F7F8FA`), kartu putih bersih bertepi tipis (`#E2E8F0`), dan palet warna yang mudah dibaca (biru kobalt `#2563EB` untuk aksi utama, hijau zamrud `#059669` untuk dana masuk/terverifikasi, merah muda/rose untuk penyaluran keluar).
   - Fokus pada kejelasan saldo: *Total Dana Terkumpul*, *Sudah Disalurkan*, dan *Saldo Saat Ini*, disertai daftar aktivitas transaksi dan bukti nota yang mudah diakses.
2. **Penghapusan Istilah Teknis di Halaman Publik:**
   - Istilah seperti `SHA-256`, `AES-256-GCM`, `HMAC-SHA512`, `PCI-DSS`, `OWASP`, `TLS 1.3`, `Maker-Checker`, `Hash-Chain`, `append-only`, `Magic Bytes`, `Settlement`, dan `Auditor (Checker) / Bendahara (Maker)` diganti dengan bahasa sehari-hari yang ramah masyarakat umum.
   - Kode sidik/verifikasi catatan tetap tersedia secara opsional di balik tombol/lipatan (*collapsible*) **`Detail Keaslian`** / **`Info Verifikasi Keaslian Catatan`** / **`Lihat Kode Keaslian Catatan`** pada halaman Laporan Dana, modal Bukti, dan Cek Donasi.
3. **Backend & Skema Database Tidak Diubah:**
   - Seluruh API (`/api/**`), mekanisme keamanan backend (hash-chain ledger, enkripsi kontak, validasi file, RBAC + 2FA, Midtrans webhook), panel admin (`/admin/**`), serta `prisma/schema.prisma` (PostgreSQL untuk Netlify DB) tetap dipertahankan 100%.

---

## 2. Daftar File yang Diubah (18 File Source)

### A. Fondasi Styling & Navigasi
- `src/app/layout.tsx`: Mengubah latar dasar menjadi `#F7F8FA` serta memperbarui judul dan deskripsi metadata publik agar lugas tanpa jargon teknis.
- `src/app/globals.css`: Menambahkan utility kartu `.oc-card` dan `.oc-card-hover` bergaya bersih serta variabel warna konsisten. *(Tetap memakai font sistem lokal sesuai aturan CSP `next.config.ts`).*
- `src/components/layout/Navbar.tsx`: Mengubah label menu publik menjadi lebih familiar:
  - `Beranda` (`/`)
  - `Laporan Dana` (`/transparansi`)
  - `Cek Donasi` (`/cek-donasi`)
  - `Daftarkan UKM` (`/daftar-ukm`)
  - `Tentang Kami` (`/tentang`)
  - CTA kanan: `Masuk Pengelola` (`/admin/login`) & `Mulai Berdonasi` (`/#program`).
- `src/components/layout/Footer.tsx`: Mengganti badge teknis dengan jaminan bahasa awam (`Rekening Resmi Lembaga`, `Nota Penyaluran Terbuka`, `Privasi Donatur Terjaga`) dan menampilkan rekening resmi serta kontak (`contactEmail` dan `contactAddress`).

### B. Beranda & Kartu Program
- `src/app/(public)/page.tsx`:
  - Mengubah hero gelap menjadi hero editorial terang dengan kartu ringkasan **Catatan Dana Bersama** (*Total Dana Terkumpul*, bar proporsi penyaluran, *Telah Disalurkan*, *Saldo Saat Ini*, jumlah program aktif & partisipasi donatur).
  - Menambahkan 4 kartu *Cara Kerja Donasi Terbuka* yang ringkas.
  - Menampilkan daftar **Aktivitas Pemasukan & Penyaluran Terbaru** bergaya feed transaksi modern.
- `src/components/public/CampaignBanner.tsx`: Mengganti badge `Audit SHA-256` menjadi `Terverifikasi Resmi`.
- `src/components/public/CampaignCard.tsx`: Penyesuaian tata letak kartu program, status (`Sedang Berjalan` / `Selesai`), progress bar biru-hijau, dan tombol `Lihat Program & Berdonasi`.

### C. Halaman Laporan Dana, Bukti Nota, Detail Program & LPJ
- `src/app/(public)/transparansi/page.tsx`: Judul dan pengantar diubah menjadi *Laporan Keuangan Terbuka — Catatan Pemasukan & Penyaluran Dana*.
- `src/components/public/TransparencyExplorer.tsx`:
  - 3 kartu ringkasan keuangan utama (*Total Dana Masuk*, *Sudah Disalurkan*, *Saldo Dana Tersedia*).
  - Panel *Posisi Dana per Program* dengan bar proporsi dana disalurkan vs sisa saldo.
  - Filter pil (`Semua Catatan`, `Dana Masuk`, `Penyaluran`, `Penyesuaian`), filter UKM/program, pencarian, serta tombol `Buka LPJ Resmi`, `Unduh CSV`, dan `Cetak`.
  - Bar status keutuhan catatan di bagian bawah dilengkapi tombol `Periksa Ulang` dan toggle opsional `Detail Keaslian` (kode verifikasi disembunyikan secara default).
- `src/components/public/ProofModal.tsx`: Mengubah tampilan slip gateway menjadi **Tanda Terima Donasi Digital** berstatus `Lunas`, serta memindahkan kode sidik catatan ke elemen `<details> Info Verifikasi Keaslian Catatan`.
- `src/app/(public)/program/[slug]/page.tsx`: Menyelaraskan palet biru kobalt, mengubah label `Terverifikasi SK` -> `Terverifikasi Resmi`, dan mengganti istilah `Auditor` / `Buku Kas` dengan bahasa yang lebih netral dan mudah dimengerti.
- `src/app/(public)/transparansi/lpj/page.tsx`: Mengganti istilah `(Maker)`, `(Checker)`, `SHA-256 Hash Chain`, `QR Audit SHA-256`, dan `append-only` pada dokumen cetak LPJ menjadi `Bendahara`, `Ketua`, dan `Verifikasi Dua Pengurus`, serta mengubah isi **QR Code LPJ** dari teks mentah JSON menjadi **URL langsung ke halaman LPJ live** (`Pindai untuk Cek Versi Live`).
- `src/components/public/LpjToolbar.tsx`: Menggabungkan 2 dropdown filter yang sebelumnya tumpang-tindih menjadi **1 dropdown terstruktur** (*Rekapitulasi Umum*, *Per Organisasi/UKM*, *Per Program Donasi*).
- `src/lib/utils/format.ts`: Menambahkan `timeZone: "Asia/Jakarta"` pada `formatDateTimeId` dan `formatShortDateId` agar jam di halaman server Netlify (WIB) selalu sinkron dengan jam browser donatur.
- `src/lib/security/gateway-receipt.ts`: Menghapus tulisan `HMAC-SHA512`, `PCI-DSS`, dan `SHA-256` dari file SVG tanda terima otomatis.

### D. Form Donasi, Lacak Donasi, Pendaftaran UKM & Tentang Kami
- `src/components/public/DonationForm.tsx` & `src/app/api/public/donations/route.ts`:
  - Mengganti istilah `"Hamba Allah"` menjadi **`"Anonim"`**, mewajibkan kolom Nama Donatur bila kotak *Anonim* tidak dicentang, serta membuat kolom form di detail program bisa di-scroll mandiri (`lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto`).
  - Menambahkan tombol **`Salin`** kode referensi, tombol **`Buka Kuitansi`**, serta menyimpan kode donasi terakhir di `localStorage` perangkat donatur.
  - Menghapus keterangan `HMAC-SHA512`, `PCI-DSS`, `SHA-256 Hash`, `*magic bytes*`, dan `AES-256`; tombol simulasi pembayaran diubah menjadi `Simulasikan Pembayaran Berhasil`.
- `src/app/(public)/cek-donasi/page.tsx` & `src/components/public/DonationLookup.tsx`: Menyederhanakan instruksi pelacakan, menambahkan tombol `Salin` dan pintasan `Donasi terakhir dari perangkat ini`, serta menaruh kode hash di balik lipatan `Lihat Kode Keaslian Catatan`.
- `src/components/public/TransparencyExplorer.tsx`: Membedakan label tombol bukti secara konsisten (`Tanda Terima` untuk Payment Gateway, `Bukti Setor` untuk transfer manual/offline, `Lihat Nota` untuk penyaluran keluar), menambah tombol `Muat Ulang Data`, dan memperjelas tombol `Periksa Ulang` -> **`Cek Keaslian Catatan`**.
- `src/app/(public)/daftar-ukm/page.tsx` & `src/components/public/UkmRegistrationForm.tsx`: Mengganti penamaan role teknis `AUDITOR / Checker` & `TREASURER / Maker` di formulir menjadi `Ketua Organisasi (Penyetuju Pengeluaran)` dan `Bendahara Organisasi (Pencatat Dana)`.
- `src/app/(public)/tentang/page.tsx`: Mengganti 6 kartu spesifikasi keamanan siber menjadi 6 poin komitmen amanah yang ramah pembaca awam, dilengkapi kotak rekening resmi dan tautan ke program & laporan dana.

### E. Penyelarasan Panel Pengelola (`/admin` & `/admin/login`) serta Pembatasan Kewenangan Super Admin
- `src/components/admin/LoginForm.tsx`, `src/components/admin/AdminDashboard.tsx`, `src/components/admin/AdminSecurityTabs.tsx`, `src/components/admin/OrgSettingsPanel.tsx`, `src/components/admin/UkmVerificationPanel.tsx`, `src/lib/db/settings.ts`:
  - Menyelaraskan tampilan halaman masuk dan dashboard pengelola ke tema terang bergaya Open Collective (`#F7F8FA`, header putih bersih, kartu putih, aksen biru kobalt `#2563EB`, tombol pil) serta menghapus istilah teknis `(Maker)`, `(Checker)`, `Scrypt`, `RFC 6238`, dan `SHA-256` dari antarmuka pengelola.
  - Saat `SUPER_ADMIN` login ke `/admin`, tab awal langsung diarahkan ke **`Verifikasi UKM Baru`** disertai kotak penjelasan peran pengawas.
- **Pembatasan Wewenang Super Admin (Otonomi Kas UKM):**
  - `src/app/api/admin/donations/[id]/action/route.ts`, `src/app/api/admin/disbursements/[id]/action/route.ts`, `src/app/api/admin/donations/route.ts`, `src/app/api/admin/disbursements/route.ts`, `src/app/api/admin/ledger/adjustment/route.ts`: Mengunci pencatatan & persetujuan kas harian UKM agar **hanya dapat dilakukan oleh Bendahara (`TREASURER`) dan Ketua (`AUDITOR`) UKM yang bersangkutan**. `SUPER_ADMIN` berperan sebagai pengawas lintas UKM (mode pantau, verifikasi legalitas pendaftaran UKM baru, manajemen akun/2FA, pengaturan platform, Audit Log global, serta menjeda program bermasalah) tanpa bisa menyetujui atau mencairkan dana UKM lain.

---

## 3. Hal Penting untuk Demo, Penggunaan & Deploy

1. **Penyesuaian Label di Panduan Simulasi:**
   - Pada dokumen `panduan simulasi/PANDUAN_SIMULASI_LIVE_WEBSITE.md`, beberapa nama tombol/menu lama kini tampil sebagai berikut:
     - `Buku Kas Live` / `Transparansi Dana` -> **`Laporan Dana`** (`/transparansi`)
     - `Daftarkan Organisasi` -> **`Daftarkan UKM`** (`/daftar-ukm`)
     - `Lihat Bukti Nota` / `Bukti Gateway` -> **`Lihat Nota`** / **`Tanda Terima`**
     - `Simulasikan Pembayaran Sukses (Webhook HMAC-SHA512)` -> **`Simulasikan Pembayaran Berhasil`**
   - Alur kerja, endpoint API, dan fungsi verifikasi tetap sama persis.
2. **Konfigurasi Database Netlify vs Lokal:**
   - File `prisma/schema.prisma` tetap memakai `provider = "postgresql"` sesuai kebutuhan produksi Netlify DB. **Jangan menimpa atau meng-commit perubahan ke `sqlite`** saat mendorong kode ke GitHub.
   - File `.env` lokal tidak ikut di-commit (terkecuali dari git).
3. **Verifikasi Sebelum Push (Terobservasi pada 11 Desember 2026):**
   - `npx prisma generate` — sukses.
   - `npx tsc --noEmit` — sukses (0 error).
   - `npx next build` — sukses (`Compiled successfully`, typechecking & linting lolos, `Generating static pages (12/12)` tanpa error).
