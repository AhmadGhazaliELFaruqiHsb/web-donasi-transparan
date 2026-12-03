# Panduan Deployment Produksi & Hardening Keamanan

Dokumen ini memandu tim kampus memindahkan **Peduli Kampus** dari pengembangan lokal (`SQLite`) ke lingkungan produksi (`PostgreSQL + HTTPS + Cloudflare WAF + Midtrans Live`).

---

## 1. Migrasi Database ke PostgreSQL (Supabase / Neon)

1. Buat project PostgreSQL di **Supabase** atau **Neon** dan aktifkan koneksi SSL (`?sslmode=require`).
2. Salin `prisma/schema.postgresql.prisma` menggantikan `prisma/schema.prisma`.
3. Set variabel `DATABASE_URL` pada environment produksi (Vercel / server).
4. Jalankan migrasi dan seed awal:
   ```bash
   npx prisma db push
   npx tsx prisma/seed.ts
   ```
5. **Segera ganti seluruh password & secret 2FA akun demo** setelah login pertama kali di produksi!

---

## 2. Konfigurasi Secret & Kunci Kriptografi

Jangan pernah menggunakan nilai contoh di `.env.example` untuk produksi. Hasilkan kunci acak baru:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Isi environment variables produksi:
- `NODE_ENV=production` (otomatis mematikan endpoint demo 2FA `/api/admin/auth/2fa-demo` dan simulator sandbox!)
- `APP_ENCRYPTION_KEY=<64-hex-acak>` (untuk AES-256-GCM enkripsi kontak donatur & secret 2FA)
- `SESSION_SECRET=<64-hex-acak>`
- `MIDTRANS_MODE=production`
- `MIDTRANS_SERVER_KEY=<Server-Key-Live-Midtrans>`
- `MIDTRANS_CLIENT_KEY=<Client-Key-Live-Midtrans>`

---

## 3. Pengaturan Payment Gateway (Midtrans / Xendit)

1. Daftarkan akun organisasi/kampus di dashboard Midtrans dengan rekening resmi organisasi.
2. Pada menu **Settings -> Configuration -> Payment Notification URL**, arahkan ke:
   ```
   https://donasi.organisasi-anda.org/api/webhooks/midtrans
   ```
3. Backend otomatis memverifikasi `signature_key` menggunakan rumus resmi `SHA512(order_id + status_code + gross_amount + ServerKey)` secara *timing-safe*, mengecek kecocokan nominal, dan menerapkan *idempotency guard*.

---

## 4. Proteksi Edge & Anti-DDoS (Cloudflare)

1. Arahkan DNS domain ke **Cloudflare** (Proxy aktif / *orange cloud*).
2. Aktifkan **SSL/TLS mode Full (Strict)** dan **TLS 1.3**.
3. Aktifkan **Cloudflare WAF Managed Rules** dan tambahkan **Rate Limiting Rule** pada:
   - `/api/admin/auth/login` (maks. 5 request / 15 menit per IP)
   - `/api/public/donations` (maks. 20 request / 10 menit per IP)
4. Aktifkan **Backup Harian Terenkripsi** pada database PostgreSQL (Point-in-Time Recovery di Supabase/Neon).
5. Untuk penyimpanan bukti transfer & nota berskala besar di serverless (Vercel), sambungkan `src/lib/security/upload.ts` ke **Cloudflare R2** atau **Supabase Storage** (bucket privat dengan signed URL).
