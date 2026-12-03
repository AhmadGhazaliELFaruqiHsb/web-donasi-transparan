# Panduan Alur Kerja & Daftar Fitur — Peduli Kampus (Multi-UKM)

Dokumen ini menjelaskan secara lengkap **cara kerja (alur end-to-end)** dan **seluruh fitur** yang tersedia pada website donasi transparan **Peduli Kampus** agar mudah dipahami oleh teman tim, pengurus UKM, mahasiswa, maupun masyarakat umum.

---

## 1. Gambaran Umum Website
**Peduli Kampus** adalah platform donasi terbuka untuk **banyak UKM / Organisasi Mahasiswa (Multi-UKM)** yang memungkinkan mahasiswa dan masyarakat:
1. Berdonasi secara langsung ke program resmi UKM tanpa perlu membuat akun.
2. Memantau **setiap rupiah dana masuk dan keluar secara real-time** beserta bukti nota/kwitansi.
3. Memverifikasi keaslian data Buku Kas secara mandiri menggunakan **rantai hash kriptografi SHA-256** (*anti-manipulasi*).
4. Mengunduh laporan **CSV/Excel** dan **Laporan Pertanggungjawaban (LPJ) Resmi Siap Cetak PDF** per UKM maupun gabungan seluruh kampus.

---

## 2. Alur Kerja Lengkap (End-to-End)

### A. Alur Pendaftaran & Validasi UKM Baru (`/daftar-ukm`)
1. Perwakilan UKM membuka halaman **`/daftar-ukm`**.
2. Mengisi identitas resmi UKM (nama, singkatan, tingkat/fakultas, email resmi, media sosial, alamat sekretariat) dan data **rekening resmi UKM**.
3. Mengisi identitas **2 pengurus berbeda** (sistem menolak otomatis jika NIM, email, atau nomor WhatsApp Ketua dan Bendahara sama):
   - **Ketua UKM** &rarr; berperan sebagai **`AUDITOR / Checker`**.
   - **Bendahara UKM** &rarr; berperan sebagai **`TREASURER / Maker`**.
4. Mengunggah **4 berkas validasi wajib** (disimpan privat dengan awalan `priv_*`, hanya bisa dibuka Super Admin):
   - SK Kepengurusan Aktif dari Kampus
   - Foto KTM Ketua UKM
   - Foto KTM Bendahara UKM
   - Foto halaman depan Buku Tabungan / e-Statement rekening resmi UKM
   - *(Opsional)* Surat Mandat / Pengantar UKM
5. **Super Admin Kemahasiswaan** login ke `/admin` &rarr; tab **Verifikasi UKM** &rarr; memeriksa kesesuaian SK, KTM, rekening, dan konfirmasi ke pengurus UKM &rarr; klik **Setujui & Buat Akun Ketua + Bendahara**.
6. Sistem otomatis membuat UKM terverifikasi + **2 kartu kredensial dan QR 2FA TOTP terpisah** untuk Ketua dan Bendahara.

### B. Alur Pembuatan Program Donasi (Terisolasi per UKM)
1. Bendahara UKM login ke `/admin/login` menggunakan **Email + Password + Kode 2FA (6 digit)**.
2. Di dalam `/admin`, Bendahara **hanya melihat ruang kerja milik UKM-nya sendiri** (tidak bisa melihat atau mengganggu program UKM lain).
3. Bendahara membuat **1 program donasi aktif** milik UKM tersebut. Program otomatis tampil di Beranda publik dengan lencana **"Terverifikasi SK"** dan rekening transfer milik UKM tersebut.

### C. Alur Mahasiswa / Masyarakat Berdonasi (3 Jalur)
- **Jalur 1 — Payment Gateway Otomatis (QRIS / Virtual Account / e-Wallet):**
  1. Donatur pilih program &rarr; pilih tab **Otomatis (QRIS/VA)** &rarr; isi nominal & nama (atau centang *Hamba Allah / Anonim*).
  2. Donatur bayar via QRIS/VA &rarr; server Payment Gateway mengirim *webhook* bertanda tangan **HMAC-SHA512**.
  3. Sistem otomatis memverifikasi signature & nominal, mencatat dana ke **Buku Kas Publik berantai hash SHA-256**, dan menerbitkan kode referensi untuk cetak **Kuitansi Digital ber-QR** di `/cek-donasi`. *(Nol campur tangan pengelola!)*
- **Jalur 2 — Transfer Rekening Resmi UKM / QRIS Statis (+ Upload Bukti):**
  1. Donatur transfer ke rekening resmi UKM pemilik program lalu unggah bukti transfer (divalidasi *magic bytes* JPG/PNG/WebP/PDF maks. 5 MB).
  2. Status awal `PENDING_VERIFICATION` (belum menambah saldo publik).
  3. **Bendahara UKM (*Maker*)** mencocokkan mutasi bank lalu klik **Cek Tahap 1** (`VERIFIED_STAGE_1`).
  4. **Ketua UKM (*Checker*)** mengecek ulang bukti lalu klik **Setujui ke Buku Kas** &rarr; dana resmi masuk Buku Kas Publik!
- **Jalur 3 — Donasi Offline / Tunai Kampus (Kotak Amal / Acara):**
  1. **Bendahara UKM** mencatat nominal di tab **Catat Donasi Offline** + wajib unggah berita acara/foto serah terima.
  2. **Ketua UKM** memverifikasi dan menyetujui agar masuk Buku Kas Publik dengan label `Donasi Offline / Tunai`.

### D. Alur Penyaluran Dana Keluar (*Maker-Checker*)
1. **Bendahara UKM (*Maker*)** membuka tab **Penyaluran Dana** &rarr; mengisi penerima, kategori, nominal, uraian penggunaan, dan **wajib unggah bukti nota/kwitansi** (+ opsional foto dokumentasi).
2. Bendahara **diblokir sistem** jika mencoba menyetujui pengajuannya sendiri.
3. **Ketua UKM (*Checker*)** mengecek nota &rarr; klik **Setujui & Publikasikan**.
4. Sistem memastikan saldo program mencukupi &rarr; mencatat pengeluaran di **Buku Kas Publik**, menampilkannya pada **Linimasa Kabar Penyaluran** di halaman program, dan otomatis memasukkannya ke **LPJ Resmi PDF**.

---

## 3. Ringkasan Lengkap Fitur Website

| Kategori | Daftar Fitur |
| :--- | :--- |
| **Portal Publik** | Beranda dengan statistik kas real-time, Kartu Program dengan cover visual tematik & lencana UKM terverifikasi, Detail Program dengan **Linimasa Penyaluran** & **Dinding Doa Donatur**, Pelacakan Status & **Kuitansi Digital Ber-QR** (`/cek-donasi`), Halaman **Daftar UKM** (`/daftar-ukm`), Halaman **Keamanan & Legalitas** (`/tentang`). |
| **Transparansi & Audit** | **Buku Kas Publik Append-Only** (`/transparansi`) dengan **SHA-256 Hash Chaining** + tombol *Verifikasi Ulang Hash Sekarang*, Filter per **UKM / Program / Jenis Mutasi**, Penampil Modal Bukti Nota, Grafik Perbandingan Dana Masuk vs Keluar, Ekspor **CSV/Excel** (anti *formula injection*), **LPJ Resmi Siap Cetak PDF** (`/transparansi/lpj`) per UKM maupun gabungan lengkap dengan QR Audit. |
| **Panel Pengelola (`/admin`)** | Login wajib **2FA TOTP (Google Authenticator / Authy)**, Isolasi Ruang Kerja per UKM (*Anti-IDOR*), Verifikasi Donasi 2 Lapis (*Maker-Checker*), Penyaluran Dana + Upload Nota, Catat Donasi Offline, Kelola Status Program (maks. 1 aktif/UKM), **Koreksi Buku Kas Append-Only** (`ADJUSTMENT`), **Verifikasi UKM Baru** (Super Admin), **Kelola Pengelola & 2FA** (*instant session revocation*), Pengaturan Platform Dinamis, **Audit Log Keamanan** (aksi gagal/diblokir berwarna merah). |
| **Standar Keamanan Internasional** | PCI-DSS (zero card storage + verifikasi webhook **HMAC-SHA512** + *idempotency*), OWASP Security Headers (`CSP`, `HSTS`, `X-Frame-Options: DENY`, `nosniff`), Password Hashing **Scrypt**, Enkripsi PII **AES-256-GCM**, Validasi Upload *Magic Bytes* + Proteksi Dokumen Privat `priv_*` (khusus Super Admin), *Rate Limiting*, Anti-Bot *Honeypot* + siap **Cloudflare Turnstile**, Health Check (`/api/health`), dan 17 Uji Keamanan Otomatis (`npm run test:security`). |
