# CimoFood: Website Resmi Reseller UMKM Cimoring

Aplikasi e-commerce ringan untuk **UMKM Cimoring** (produksi mandiri sejak 2017, berizin PIRT dan bersertifikat Halal), dikembangkan oleh Kelompok 2 Teknik Informatika Universitas Muhammadiyah Purwokerto menggunakan **Next.js 16 (App Router, JavaScript)**, **Tailwind CSS**, **GSAP + Lenis** (khusus beranda), **Supabase**, dan **Midtrans Snap**.

## Menjalankan Proyek Secara Lokal

1. Instal dependensi:
   ```bash
   npm install
   ```
2. Jalankan server pengembangan lokal (otomatis memakai mode preview lokal bila `.env.local` belum dibuat):
   ```bash
   npm run dev
   ```
3. Buka `http://localhost:3000` untuk toko utama dan `http://localhost:3000/admin` untuk dasbor pengelola.
4. Jalankan pengujian unit, pemeriksaan kode, dan kompilasi produksi:
   ```bash
   npm test
   npm run lint
   npm run build
   ```

## Ringkasan Fitur & Pengamanan Produksi

- **Keamanan Mode Produksi:** Fallback login preview (`cimofood_preview_admin`) dan penyimpanan `.local-data.json` otomatis terkunci di luar `NODE_ENV=development` maupun di lingkungan cloud (Netlify). Sesi admin diperbarui otomatis oleh `src/proxy.js`.
- **Proteksi API & Upload:** Pembatas laju request per IP (`src/lib/rate-limit.js`), kolom *honeypot* anti-bot di checkout dan login admin, serta validasi *magic bytes* biner (`JPG`, `PNG`, `WebP`) pada seluruh unggahan bukti bayar, bukti packing 4 lapis, dan QRIS.
- **Transaksi Atomik & Proteksi Margin Ujrah:** Pembuatan pesanan memakai fungsi RPC atomik PostgreSQL `cimofood_create_order` dengan retry 3x jika kode unik bertabrakan. Sesi Midtrans Snap otomatis membatasi channel berbiaya rendah (QRIS & E-Wallet) untuk order di bawah `Rp75.000` dan membuka Virtual Account untuk order `>= Rp75.000`, serta mencatat estimasi potongan MDR ke `payment_fee` agar hitungan ujrah bersih dan infak 2,5% akurat.
- **Performa & SEO Media Sosial:** Seluruh foto katalog dikompresi ke format `.webp` (< 80 KB per file), beranda `/` dan `/katalog` menggunakan ISR (`revalidate = 60`) + *on-demand* `revalidatePath` saat admin memperbarui stok/harga, dilengkapi OpenGraph WhatsApp (`/images/og-cimofood.jpg`), `sitemap.xml`, dan `robots.txt`.
- **Operasional Tim:** Notifikasi instan ke grup Telegram admin (`src/lib/telegram.js`), tombol salin rekening/nominal/resi + *deep-link* lacak kurir (J&T, JNE, Anteraja) di `/cek-pesanan`, pesan WA kontekstual dengan tautan bayar 1-klik dari `/admin`, serta *cron keep-alive* anti *auto-pause* Supabase (`GET /api/health`).

## Checklist Saat Siap Hosting Nanti

Ketika tim sudah siap mempublikasikan website ke internet, ikuti urutan berikut:

### 1. Strategi Domain (Alokasi Budget Rp150.000)
- **Opsi Hemat (~Rp15.000 s.d. Rp25.000/tahun):** `cimofood.my.id` atau `cimoring.biz.id`. Sisa anggaran Rp125.000+ dapat disimpan untuk subsidi promo ongkir/kemasan atau cadangan biaya MDR transaksi.
- **Opsi Komersial Standar (~Rp135.000 s.d. Rp150.000/tahun pertama):** `cimofood.com` (perhatikan biaya perpanjangan tahun ke-2 bila usaha diteruskan pasca-UAS).
- Keduanya otomatis mendapat sertifikat HTTPS/SSL gratis melalui Netlify DNS atau Cloudflare DNS.

### 2. Penyiapan Supabase & Midtrans
1. Ikuti langkah di `SUPABASE_SETUP.md`: buat project Supabase region **Singapore**, jalankan `supabase/schema.sql`, matikan *Allow new users to sign up*, dan buat akun email admin.
2. Buat grup Telegram internal Kelompok 2 + bot lewat `@BotFather` (opsional, gratis), lalu ambil `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID`.
3. Di dashboard Midtrans, uji memakai kunci **Sandbox** terlebih dahulu. Saat berpindah ke **Production**, arahkan *Payment Notification URL* ke:
   `https://<domain-resmi>/api/payments/midtrans/webhook`

### 3. Deploy ke Netlify & Aktivasi Keep-Alive
1. Hubungkan repositori GitHub ke Netlify (konfigurasi Node 22 dan security headers sudah siap di `netlify.toml`).
2. Isi seluruh variabel dari `.env.example` di menu **Site configuration -> Environment variables** Netlify (termasuk `NEXT_PUBLIC_SITE_URL=https://<domain-resmi>`).
3. Lengkapi data asli mitra Cimoring lewat tab **Rekap & Pengaturan** dan **Stok & Harga** di `/admin` (lihat kartu *Checklist Data Mitra Pra-Rilis*).
4. Di repositori GitHub, tambahkan Actions Repository Variable `SITE_URL` berisi `https://<domain-resmi>` (dan secret `CRON_SECRET` jika digunakan) agar workflow `.github/workflows/supabase-keepalive.yml` mem-ping `/api/health` otomatis setiap 3 hari.
