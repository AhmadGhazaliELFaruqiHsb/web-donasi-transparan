# Panduan Lengkap Fitur & Alur Kerja — Peduli Kampus (Multi-UKM)

Panduan ini menjelaskan secara rinci seluruh halaman, fitur, hak akses per peran, contoh skenario end-to-end, akun demo, serta langkah persiapan sebelum menerima donasi uang nyata di **https://peduli-kampus-donasi.netlify.app**.

---

## 1. Fitur Portal Publik (Tanpa Login — Untuk Mahasiswa & Masyarakat)

### A. Beranda (`/`)
- **Ringkasan Kas Real-Time:** Total dana masuk terverifikasi, total dana tersalurkan, sisa saldo terkelola, serta indikator live keutuhan rantai hash **SHA-256**.
- **Daftar Program Donasi Aktif:** Setiap kartu menampilkan **Cover Visual Tematik**, lencana **UKM Pengelola Terverifikasi SK**, progres target, perbandingan dana tersalurkan vs sisa saldo, dan jumlah donasi masuk.
- **Mutasi Terbaru Real-Time:** Cuplikan arus dana masuk & keluar terakhir di seluruh kampus.
- **4 Pilar Keamanan:** Ringkasan perlindungan PCI-DSS, Hash-Chain, Maker-Checker, dan AES-256/OWASP.

### B. Halaman Detail Program & Form Donasi (`/program/[slug]`)
- **Identitas Program & UKM:** Banner visual penuh, lencana UKM terverifikasi, lokasi, progres target, dan tombol pintasan **Buka LPJ Resmi Program (PDF)**.
- **Linimasa Kabar Penyaluran:** Daftar kronologis setiap penyaluran dana yang telah disetujui Ketua/Auditor lengkap dengan penerima, uraian, nama penyetuju, dan tautan **Lihat Bukti Nota**.
- **Dinding Doa & Dukungan Donatur:** Menampilkan doa/pesan serta inisial donatur (atau *Hamba Allah* jika anonim).
- **Form Donasi Terpadu (2 Jalur Online):**
  1. **Otomatis (QRIS / Virtual Account / e-Wallet):** Memunculkan **QR Code QRIS** langsung di layar (atau tombol checkout Midtrans Snap saat kunci live dipasang). Begitu sukses, otomatis tercatat ke Buku Kas + diterbitkan **Slip Bukti Settlement Digital**.
  2. **Transfer Rekening Resmi UKM / QRIS Statis:** Otomatis menampilkan **nomor rekening milik UKM pengelola program tersebut** + unggah bukti transfer (divalidasi *magic bytes*).
  - Dilengkapi opsi **Donasi Anonim (Hamba Allah)**, input kontak terenkripsi AES-256-GCM, dan proteksi anti-bot *honeypot*.

### C. Transparansi & Buku Kas Publik (`/transparansi`)
- **Banner Verifikasi Integritas:** Tombol **"Verifikasi Ulang Hash Sekarang"** untuk mengaudit secara langsung keutuhan seluruh rantai hash **SHA-256** dan konsistensi saldo.
- **Grafik Visual Aliran Dana:** Bar perbandingan dana masuk vs dana tersalurkan per program.
- **Filter Lengkap:** Filter berdasarkan **UKM / Ormawa**, **Program**, **Jenis Mutasi** (`Masuk` / `Keluar`), serta pencarian kode/nama/keterangan.
- **Bukti Transaksi yang Dapat Diklik Semua Baris:**
  - Transaksi keluar & manual/offline memiliki tombol **`Bukti`** (membuka foto/PDF nota, bukti transfer, atau berita acara).
  - Transaksi otomatis Payment Gateway memiliki tombol **`Bukti Gateway`** (membuka Slip Settlement Digital / Sertifikat Verifikasi HMAC-SHA512 + tautan Kuitansi Ber-QR).
- **Ekspor Data:** Unduh **CSV/Excel** (aman dari formula injection), cetak tabel, atau buka **LPJ Resmi PDF**.

### D. Laporan Pertanggungjawaban Resmi (`/transparansi/lpj`)
- Dapat difilter **Gabungan Seluruh UKM**, **Per 1 UKM**, atau **Per 1 Program**.
- Kop surat, rekening resmi, serta nama penandatangan (**Bendahara & Ketua UKM**) otomatis menyesuaikan UKM yang dipilih.
- Memuat **QR Audit SHA-256**, neraca dana masuk per jalur & keluar per kategori, rekap saldo per program, rincian nota penyaluran, serta format cetak A4 siap simpan sebagai PDF.

### E. Cek Status & Kuitansi Digital (`/cek-donasi`)
- Donatur memasukkan kode referensi (contoh: `DON-2026-GW001`) atau memindai QR kuitansi (`?code=...`).
- Menampilkan status transaksi, entri Buku Kas + hash SHA-256, **QR Verifikasi**, dan tombol **Cetak / Simpan Kuitansi (PDF)** tanpa mengekspos kontak pribadi.

### F. Pendaftaran UKM Baru (`/daftar-ukm`)
- Formulir resmi pendaftaran UKM/Ormawa baru dengan syarat validasi:
  1. Identitas resmi UKM (nama, singkatan, tingkat/fakultas, email, media sosial, sekretariat).
  2. Upload **SK Kepengurusan Aktif** (+ opsional Surat Mandat).
  3. Data & upload **KTM Ketua UKM (Checker)** serta **KTM Bendahara UKM (Maker)** — sistem otomatis menolak jika NIM, email, atau nomor WA Ketua & Bendahara sama.
  4. Data rekening resmi UKM + upload **Foto Halaman Depan Buku Tabungan / e-Statement**.
- Seluruh dokumen disimpan privat (`priv_*`) khusus Super Admin.

### G. Keamanan & Legalitas (`/tentang`)
- Menjelaskan 6 lapis keamanan standar internasional, rekening resmi platform, serta kontak pengawas kampus.

---

## 2. Fitur Panel Pengelola (`/admin` — Wajib Login + 2FA TOTP)

### Pembagian Hak Akses & Isolasi Multi-UKM

| Peran | Ruang Lingkup | Akses yang Diizinkan | Pembatasan Sistem |
| :--- | :--- | :--- | :--- |
| **Bendahara UKM (`TREASURER` / Maker)** | **Terisolasi 1 UKM** | Cek Tahap 1 transfer manual UKM-nya, catat donasi offline/tunai (+ berita acara), ajukan penyaluran dana (+ wajib nota), buat & ubah status **maks. 1 program aktif** milik UKM-nya, lihat Audit Log UKM-nya. | Diblokir menyetujui (*Approve*) transaksi sendiri; diblokir (`403`) mengakses/mengubah data UKM lain; tidak bisa akses berkas privat SK/KTM. |
| **Ketua / Auditor UKM (`AUDITOR` / Checker)** | **Terisolasi 1 UKM** | Menyetujui/menolak akhir donasi manual, donasi offline, dan penyaluran dana milik UKM-nya agar masuk Buku Kas Publik; mencatat **Koreksi Buku Kas Append-Only** (`ADJUSTMENT`); mencetak LPJ UKM-nya; memantau Audit Log UKM-nya. | Diblokir menyetujui transaksi buatannya sendiri; diblokir (`403`) mengakses UKM lain; tidak bisa menghapus baris Buku Kas. |
| **Super Admin Kampus (`SUPER_ADMIN`)** | **Global Lintas UKM** | Memeriksa berkas privat SK/KTM & **menyetujui pendaftaran UKM baru** (otomatis menghasilkan 2 akun + QR 2FA terpisah untuk Ketua & Bendahara), mengelola seluruh akun pengelola (+ *instant session revocation*), mengubah pengaturan platform dinamis, dan mengawasi seluruh Audit Log. | Tetap terikat aturan anti *self-approval* (*Maker-Checker*) dan tidak dapat menghapus entri Buku Kas maupun Audit Log. |

### Pewarnaan Audit Log Keamanan (`/admin` &rarr; tab `Audit Log Keamanan`)
- **Merah (lencana + ikon peringatan + sorotan baris):** Seluruh aksi gagal, diblokir, atau ditolak (`LOGIN_FAILED_*`, `BLOCKED_SELF_APPROVAL_*`, `BLOCKED_CROSS_UKM_ACCESS`, `BLOCKED_HONEYPOT_*`, `REJECTED_*`, `DEACTIVATE_*`).
- **Hijau:** Login 2FA sukses, settlement otomatis, persetujuan ke Buku Kas, aktivasi akun.
- **Kuning/Amber:** Verifikasi Tahap 1, koreksi buku kas, pembaruan data/status.
- **Abu-abu:** Aktivitas umum (pembuatan program, logout, inisialisasi sistem).

---

## 3. Contoh Alur Kerja End-to-End

1. **Pendaftaran UKM:** UKM mendaftar di `/daftar-ukm` &rarr; Super Admin mengecek SK/KTM/Buku Tabungan di tab **Verifikasi UKM** &rarr; klik **Setujui** &rarr; sistem menerbitkan ruang UKM terisolasi + 2 kartu kredensial & QR 2FA terpisah untuk Ketua dan Bendahara.
2. **Donasi Masuk Otomatis (QRIS/VA):** Mahasiswa membayar lewat QRIS/VA &rarr; Midtrans mengirim webhook HMAC-SHA512 &rarr; server melakukan cek 2 arah ke Midtrans &rarr; dana otomatis masuk Buku Kas SHA-256 + Slip Bukti Settlement Digital tercipta (**tanpa campur tangan admin**).
3. **Donasi Masuk Manual / Offline:** Donatur transfer manual + unggah bukti (atau Bendahara input kotak amal kampus + berita acara) &rarr; Bendahara klik **Cek Tahap 1** &rarr; Ketua UKM klik **Setujui ke Buku Kas** &rarr; dana resmi tampil di Buku Kas Publik.
4. **Penyaluran Dana Keluar:** Bendahara mengajukan penyaluran + unggah nota &rarr; Ketua UKM memeriksa nota & klik **Setujui & Publikasikan** &rarr; saldo berkurang otomatis, muncul di Linimasa Penyaluran & Buku Kas Publik, serta masuk ke LPJ Resmi PDF.

---

## 4. Akun Demo Uji Coba (Mode Demo Saat Ini)

Login melalui **https://peduli-kampus-donasi.netlify.app/admin/login** *(QR & kode 2FA live tersedia di panel samping halaman login khusus mode demo)*:

| Peran & UKM | Email | Password |
| :--- | :--- | :--- |
| **Super Admin (Global + Verifikasi UKM Mapala)** | `admin@kampus.ac.id` | `SuperAdmin#2026` |
| **BEM Universitas — Bendahara (Maker)** | `bendahara@kampus.ac.id` | `Bendahara#2026` |
| **BEM Universitas — Ketua / Auditor (Checker)** | `auditor@kampus.ac.id` | `Auditor#2026` |
| **UKM KSR PMI — Bendahara (Maker)** | `bendahara.ksr@kampus.ac.id` | `KsrBendahara#2026` |
| **UKM KSR PMI — Ketua (Checker)** | `ketua.ksr@kampus.ac.id` | `KsrKetua#2026` |
| **UKM Penalaran & Riset — Bendahara (Maker)** | `bendahara.riset@kampus.ac.id` | `RisetBendahara#2026` |
| **UKM Penalaran & Riset — Ketua (Checker)** | `ketua.riset@kampus.ac.id` | `RisetKetua#2026` |

---

## 5. Checklist Wajib Sebelum Menerima Uang Donasi Nyata

Sebelum website digunakan untuk penggalangan dana sungguhan di masyarakat:
1. **Matikan Helper 2FA Demo:** Hapus variabel `ALLOW_DEMO_2FA_HELPER` di Netlify Environment Variables lalu redeploy.
2. **Aktifkan Midtrans Produksi:** Ubah `MIDTRANS_MODE=production`, masukkan `MIDTRANS_SERVER_KEY` live, dan arahkan *Payment Notification URL* di dashboard Midtrans ke `https://peduli-kampus-donasi.netlify.app/api/webhooks/midtrans`.
3. **Ganti Akun Demo:** Nonaktifkan seluruh akun demo di tab **Kelola Pengelola & 2FA** dan buat akun pengurus asli dengan QR 2FA masing-masing.
4. **Pasang Cloudflare WAF & Turnstile (Disarankan):** Sambungkan domain kustom organisasi lewat Cloudflare (TLS 1.3 + WAF Rate Limit) dan isi `TURNSTILE_SECRET_KEY`.
5. **Aktifkan Email Kuitansi (Opsional):** Isi `RESEND_API_KEY` dan `EMAIL_FROM` agar donatur otomatis menerima kuitansi via email.
