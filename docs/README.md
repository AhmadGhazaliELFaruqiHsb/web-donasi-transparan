# Indeks Dokumentasi — Peduli Kampus (Platform Donasi Transparan Multi-UKM)

Seluruh dokumentasi proyek **Peduli Kampus** disusun terpisah per topik di dalam folder `docs/` agar mudah dibaca oleh pengembang, kolaborator GitHub, pengurus UKM, maupun pengawas kampus.

## Daftar Dokumen

| No | File | Isi & Kegunaan |
| :--- | :--- | :--- |
| 1 | [01-RANGKUMAN-PERCAKAPAN-PROYEK.md](./01-RANGKUMAN-PERCAKAPAN-PROYEK.md) | Kronologi lengkap perjalanan pengembangan proyek dari pertanyaan konsep awal, perancangan arsitektur, penyempurnaan fitur & keamanan, upgrade Multi-UKM, kolaborasi GitHub, hingga deploy permanen 24/7 di Netlify. |
| 2 | [02-SPESIFIKASI-TEKNIS-DAN-ARSITEKTUR.md](./02-SPESIFIKASI-TEKNIS-DAN-ARSITEKTUR.md) | Spesifikasi teknis lengkap: tech stack, diagram arsitektur, skema database PostgreSQL (9 tabel + ERD), standar keamanan internasional (PCI-DSS, OWASP, AES-256-GCM, 2FA TOTP, SHA-256 Hash Chain, Anti-IDOR), katalog API, dan variabel environment. |
| 3 | [03-PANDUAN-FITUR-DAN-ALUR-KERJA.md](./03-PANDUAN-FITUR-DAN-ALUR-KERJA.md) | Penjelasan lengkap seluruh fitur portal publik, buku kas & LPJ resmi, pendaftaran & validasi UKM, panel pengelola terisolasi per UKM, contoh skenario end-to-end, akun demo, dan checklist sebelum memakai dana riil. |
| 4 | [04-CATATAN-PERUBAHAN-UI-OPEN-COLLECTIVE.md](./04-CATATAN-PERUBAHAN-UI-OPEN-COLLECTIVE.md) | Catatan lengkap seluruh perubahan sejak commit `4651568` (`0b6f001`, `485825d`, `b5c61c3`): UI Open Collective publik & admin, pembatasan wewenang Super Admin, perbaikan UX, serta aturan sinkronisasi tim dan AI Agent. |
| 5 | [STRUKTUR_PROYEK.md](./STRUKTUR_PROYEK.md) | Peta struktur direktori dan pembagian file kode sumber (`src/`, `prisma/`, `netlify/`, `scripts/`). |
| 6 | [DEPLOYMENT_SECURITY.md](./DEPLOYMENT_SECURITY.md) | Panduan *hardening* keamanan produksi, migrasi PostgreSQL, konfigurasi Midtrans Live, dan Cloudflare WAF. |

## Tautan Penting Proyek
- **Website Live Permanen (24/7 HTTPS):** https://peduli-kampus-donasi.netlify.app
- **Repository GitHub Publik:** https://github.com/AhmadGhazaliELFaruqiHsb/web-donasi-transparan
- **Dashboard Netlify:** https://app.netlify.com/projects/peduli-kampus-donasi
