# Catatan Perubahan & Sinkronisasi Tim / AI Agent (Sejak Pull `4651568`)

**Tanggal Pembaruan:** 11 Desember 2026  
**Baseline Pull Sebelumnya:** Commit `4651568` (*"docs: tambah rangkuman percakapan proyek, spesifikasi teknis, dan panduan lengkap fitur"*)  
**Rangkaian Commit Baru:** `0b6f001` &rarr; `485825d` &rarr; `b5c61c3` *(+ pembaruan dokumentasi ini)*  
**Target Produksi:** `https://peduli-kampus-donasi.netlify.app` (branch `main`, auto-deploy Netlify)

Dokumen ini merangkum **seluruh perubahan desain, perilaku UI/UX, aturan hak akses backend, serta batasan teknis penting** sejak versi pull terakhir (`4651568`) agar seluruh anggota kelompok **dan AI Agent masing-masing** tetap *on track* dan tidak menimpa keputusan arsitektur terbaru.

---

## 1. Ringkasan Kronologi Commit Sejak `4651568`

1. **Commit `0b6f001` — Perombakan Total UI Publik Bergaya Open Collective:**
   - Mengubah tampilan seluruh halaman publik dari nuansa gelap/teknis menjadi desain terang bersih ala **Open Collective** (`#F7F8FA`, kartu putih `.oc-card`, aksen biru kobalt `#2563EB` dan hijau zamrud `#059669`).
   - Menghilangkan istilah kriptografi/keamanan teknis (`SHA-256`, `AES-256-GCM`, `HMAC-SHA512`, `PCI-DSS`, `OWASP`, `TLS 1.3`, `Maker-Checker`, `Hash-Chain`, `append-only`, `Magic Bytes`, `Settlement`) dari tampilan utama agar ramah khalayak umum.
   - Kode keaslian catatan tidak dihapus dari backend, melainkan disembunyikan di balik komponen lipat opsional (**`Detail Keaslian`**, **`Info Verifikasi Keaslian Catatan`**, **`Lihat Kode Keaslian Catatan`**).

2. **Commit `485825d` — Perbaikan Hasil Audit Simulasi 1 (UX Donatur & Konsistensi Bukti):**
   - **Zona Waktu WIB (`Asia/Jakarta`):** Memperbaiki perbedaan jam Server Component (UTC di Netlify) vs Client Component (browser WIB) pada [format.ts](file:///c:/Users/LENOVO/Documents/Kewarganegaraan/Tubes%20website/web-donasi-transparan/src/lib/utils/format.ts).
   - **Scroll Mandiri Form Donasi:** Menjadikan kolom kanan `/program/[slug]` bisa di-scroll independen (`lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto`).
   - **Istilah Netral `"Anonim"` & Wajib Isi Nama:** Mengganti `"Hamba Allah"` menjadi `"Anonim"` (serta menormalkan tampilan entri lama), dan mewajibkan kolom Nama Donatur saat kotak *Anonim* tidak dicentang.
   - **Kemudahan Pelacakan Donasi:** Menambah tombol **`Salin`**, tautan **`Buka Kuitansi`**, serta menyimpan kode transaksi terakhir ke `localStorage` (`peduli_kampus_last_donation`) agar muncul pintasan otomatis di `/cek-donasi`.
   - **Konsistensi Bukti & Slip SVG:** Membedakan label tombol bukti di `/transparansi` (**`Tanda Terima`** untuk Payment Gateway, **`Bukti Setor`** untuk manual/offline, **`Lihat Nota`** untuk penyaluran keluar), menambah tombol **`Muat Ulang Data`**, memperjelas tombol verifikasi hash menjadi **`Cek Keaslian Catatan`**, dan membersihkan teks `HMAC-SHA512`/`PCI-DSS`/`SHA-256` di [gateway-receipt.ts](file:///c:/Users/LENOVO/Documents/Kewarganegaraan/Tubes%20website/web-donasi-transparan/src/lib/security/gateway-receipt.ts).
   - **Penyempurnaan LPJ:** QR LPJ kini berisi **URL langsung ke halaman LPJ live** (bukan JSON mentah) dan 2 dropdown pada `LpjToolbar.tsx` digabung menjadi **1 dropdown terstruktur**.

3. **Commit `b5c61c3` — Hasil Audit Simulasi 2 & 3 (Otonomi Kas UKM & Penyelarasan UI Admin):**
   - **Pembatasan Wewenang `SUPER_ADMIN`:** Super Admin tidak lagi dapat menginput, memverifikasi tahap 1, menolak, menyetujui transaksi kas harian UKM, ataupun mencatat penyesuaian kas UKM. Pengelolaan kas harian murni eksklusif **Bendahara (`TREASURER`)** dan **Ketua (`AUDITOR`)** UKM masing-masing.
   - **Penyelarasan UI Admin:** Halaman `/admin/login` dan `/admin` beserta sub-panelnya diselaraskan ke gaya terang Open Collective, tab default `SUPER_ADMIN` diarahkan ke **`Verifikasi UKM Baru`**, serta istilah `(Maker)`, `(Checker)`, `Scrypt`, `RFC 6238`, dan `SHA-256` dihapus dari UI pengelola.

---

## 2. Daftar Lengkap Perubahan File & Perilaku Terbaru

### A. Tampilan Global, Navigasi & Utilitas
- `src/app/layout.tsx` & `src/app/globals.css`: Tema dasar `#F7F8FA`, kelas `.oc-card` dan `.oc-card-hover`, metadata publik lugas. *(Tanpa font eksternal CDN karena CSP ketat di `next.config.ts`).*
- `src/components/layout/Navbar.tsx`: Menu utama -> **`Beranda`** (`/`), **`Laporan Dana`** (`/transparansi`), **`Cek Donasi`** (`/cek-donasi`), **`Daftarkan UKM`** (`/daftar-ukm`), **`Tentang Kami`** (`/tentang`), CTA **`Mulai Berdonasi`** (`/#program`) dan **`Masuk Pengelola`** (`/admin/login`).
- `src/components/layout/Footer.tsx`: Menampilkan rekening resmi & kontak (`contactEmail`, `contactAddress`) dengan 3 lencana non-teknis (`Rekening Resmi Lembaga`, `Nota Penyaluran Terbuka`, `Privasi Donatur Terjaga`).
- `src/lib/utils/format.ts`: `formatDateTimeId` dan `formatShortDateId` kini memaksa `timeZone: "Asia/Jakarta"`.
- `src/lib/db/settings.ts`: Jabatan penandatangan default diubah menjadi `Bendahara Umum Aliansi` dan `Ketua / Pengawas Aliansi`. *(Catatan: jika Netlify Blobs key `org-profile` sudah terisi nilai lama di produksi, LPJ tetap menormalkan teks `(Maker)`/`(Checker)` secara otomatis saat dirender).*

### B. Halaman & Komponen Publik
- `src/app/(public)/page.tsx`: Hero terang dengan kartu **Catatan Dana Bersama**, 4 langkah *Cara Kerja Donasi Terbuka* (menjelaskan perbedaan pembayaran otomatis langsung tercatat vs transfer manual diverifikasi pengurus), kartu program, dan feed aktivitas terbaru.
- `src/components/public/CampaignBanner.tsx` & `src/components/public/CampaignCard.tsx`: Badge `Audit SHA-256` -> `Terverifikasi Resmi`; tata letak kartu program disederhanakan.
- `src/app/(public)/program/[slug]/page.tsx`: Scroll independen form kanan, inisial anonim `HA` -> `AN`, tampilan `Anonim`, tautan `Lihat Laporan Dana`, serta entri donasi Payment Gateway lama tanpa `proofUrl` (mis. `DON-2026-GW003`) tetap diberi tautan `Lihat Tanda Terima` ke `/cek-donasi?code=...`.
- `src/components/public/DonationForm.tsx` & `src/app/api/public/donations/route.ts`: Label `Anonim`, nama wajib diisi bila tidak anonim, tombol `Salin` & `Buka Kuitansi`, simpan riwayat ke `localStorage`, tombol simulator menjadi `Simulasikan Pembayaran Berhasil`.
- `src/lib/security/gateway-receipt.ts`: SVG slip otomatis gateway bebas jargon kriptografi.
- `src/app/(public)/transparansi/page.tsx`, `src/components/public/TransparencyExplorer.tsx`, & `src/components/public/ProofModal.tsx`:
  - Seluruh transaksi `Payment Gateway` membuka modal **Tanda Terima Donasi Digital** (`Tanda Terima`), transaksi manual/offline membuka `proofUrl` (`Bukti Setor`), dan penyaluran membuka `proofUrl` (`Lihat Nota`).
  - Tombol baru `Muat Ulang Data` (`router.refresh()`); tombol cek hash bernama `Cek Keaslian Catatan`; detail hash di balik `Detail Keaslian` / `<details>`.
- `src/app/(public)/transparansi/lpj/page.tsx` & `src/components/public/LpjToolbar.tsx`: 1 dropdown cakupan LPJ terstruktur + QR berisi URL live LPJ.
- `src/app/(public)/cek-donasi/page.tsx` & `src/components/public/DonationLookup.tsx`: Pintasan kode terakhir dari `localStorage`, tombol `Salin`, normalisasi tampilan `Anonim`.
- `src/app/(public)/daftar-ukm/page.tsx`, `src/components/public/UkmRegistrationForm.tsx`, & `src/app/(public)/tentang/page.tsx`: Bahasa ramah awam dan 6 komitmen amanah.
- `src/lib/db/bootstrap.ts`: Seed `DON-2026-GW002` menggunakan `donorDisplayName: "Anonim"`.

### C. API Admin & Panel Pengelola (`/admin` & `/admin/login`)
- **Kontrak Hak Akses Backend Terbaru (Wajib Dipertahankan):**
  - `POST /api/admin/donations` (input donasi offline): hanya **`TREASURER`**
  - `POST /api/admin/disbursements` (ajukan penyaluran): hanya **`TREASURER`**
  - `POST /api/admin/donations/[id]/action`: `VERIFY_STAGE_1` hanya **`TREASURER`**, `APPROVE` hanya **`AUDITOR`**, `REJECT` hanya **`TREASURER` / `AUDITOR`** (`SUPER_ADMIN` diblokir `403`).
  - `POST /api/admin/disbursements/[id]/action`: hanya **`AUDITOR`** (`SUPER_ADMIN` diblokir `403`).
  - `POST /api/admin/ledger/adjustment`: hanya **`AUDITOR`** (`SUPER_ADMIN` diblokir `403`).
  - `GET /api/admin/*` & `POST /api/admin/ukm-registrations/[id]/review` & `/api/admin/users` & `/api/admin/settings` & `PATCH /api/admin/campaigns`: **`SUPER_ADMIN`** tetap berwenang penuh untuk pengawasan lintas UKM, verifikasi pendaftaran UKM, manajemen akun/2FA, pengaturan platform, dan menjeda program bermasalah.
- **UI Panel Pengelola:** `LoginForm.tsx`, `AdminDashboard.tsx`, `AdminSecurityTabs.tsx`, `UkmVerificationPanel.tsx`, dan `OrgSettingsPanel.tsx` kini memakai gaya terang Open Collective (`#F7F8FA`, tombol biru kobalt) dan menampilkan pesan mode pantau (*read-only*) bagi `SUPER_ADMIN` pada tab transaksi UKM.

---

## 3. Aturan Wajib untuk Anggota Tim & AI Agent Lain

Agar kode tidak mundur atau rusak saat diedit oleh anggota tim maupun AI Agent lain:

1. **Jangan Kembalikan Jargon Teknis ke UI Publik/Admin:** Hindari memunculkan `SHA-256`, `AES-256`, `HMAC-SHA512`, `PCI-DSS`, `OWASP`, `Scrypt`, `Maker-Checker`, `Checker/Maker`, atau `Hamba Allah` di teks antarmuka. Gunakan istilah awam yang fleksibel (`Anonim`, `Pencatat Dana`, `Pemeriksa / Penyetuju`, `Tanda Terima`, `Detail Keaslian` dalam lipatan opsional).
2. **Jangan Kembalikan Izin Approve Kas ke `SUPER_ADMIN`:** Pemisahan otonomi kas UKM merupakan keputusan audit agar Super Admin berperan murni sebagai pengawas/regulator kampus, bukan pengendali uang harian UKM.
3. **Hormati CSP di `next.config.ts`:** `font-src 'self' data:` dan `script-src 'self' 'unsafe-inline'` melarang CDN eksternal (seperti Google Fonts CDN atau script eksternal) kecuali CSP sengaja diubah.
4. **Jangan Commit Perubahan `prisma/schema.prisma` ke SQLite:** `prisma/schema.prisma` wajib tetap `provider = "postgresql"` agar auto-deploy Netlify DB berjalan mulus. Jika ingin tes lokal memakai SQLite, lakukan secara sementara di lokal tanpa men-commit perubahan skema.
5. **Sinkronisasi Panduan Demo:** Panduan demo terbaru untuk presentasi tersimpan di luar repo pada `panduan simulasi/PANDUAN_SIMULASI_LIVE_WEBSITE.md` & `panduan simulasi/SKRIP_SOSIALISASI_ASTACALA.md`.
6. **Penyesuaian Terminologi Peran Fleksibel (14 Desember 2026):** Seluruh label antarmuka pada `/daftar-ukm`, `UkmRegistrationForm.tsx`, `DonationForm.tsx`, `TransparencyExplorer.tsx`, `program/[slug]/page.tsx`, `tentang/page.tsx`, `lpj/page.tsx`, dan komponen `admin/*` diperbarui dari istilah kaku `Ketua / Bendahara` menjadi julukan peran fungsional **`Pencatat Dana`** (`TREASURER` — mis. Bendahara atau PJ Keuangan) dan **`Pemeriksa / Penyetuju`** (`AUDITOR` — mis. Ketua, Sekretaris, atau Koordinator yang diberi mandat).
7. **Status Verifikasi Build Terakhir (14 Desember 2026):** `npx prisma generate`, `npx tsc --noEmit`, dan `npx next build` seluruhnya berjalan sukses dengan exit code `0`.
