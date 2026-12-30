# CimoFood Product Showcase — Specification (`docs/SPEC.md`)

## 1. Ringkasan Produk
- **Nama Brand:** CimoFood (Reseller Resmi UMKM Cimoring)
- **Mitra Produsen:** UMKM Cimoring (Tyas Snack), usaha keluarga di Purwokerto sejak **2017**, berizin **PIRT Dinkes** dan bersertifikasi **Halal**.
- **Tujuan Website:** **Product Showcase** murni bergaya Pop-Poster Neo-Brutalist dengan storytelling dan animasi *seamless* untuk presentasi UAS Kewirausahaan Kelompok 2 Teknik Informatika, Universitas Muhammadiyah Purwokerto (UMP).
- **URL Deploy (Tetap):** `https://cimofood.netlify.app` (Netlify Site ID: `9e137a95-3811-44bb-b94f-cc83f63af5c2`).

## 2. Ruang Lingkup (Apa yang Dihapus vs Dibangun)
### Dihapus Total (Non-Marketplace)
- Tidak ada keranjang belanja (*cart*), checkout, halaman katalog terpisah, cek pesanan, sistem akun/login, halaman admin, Midtrans, maupun database Supabase.
- Seluruh route `(shop)/`, `admin/`, `api/`, dan `supabase/` dihapus agar repo bersih, cepat, dan statis sepenuhnya di Netlify.

### Dibangun (Single-Page Storytelling Showcase)
1. **Minimal Floating Header:** Logo `CIMOFOOD`, jump navigation (`Cerita`, `6 Rasa`, `Putar Rasa`, `Cara Pesan`), toggle tema Light/Dark, dan tombol CTA `Tanya Stok WA`.
2. **Bab 1 — Zoom-Through Typographic Hero (`#zoom`):** Teks `CIMORING` membesar menembus layar mengikuti scroll, latar berubah *seamless* dari Cobalt Blue (`#1d3fd6`) ke Butter Yellow (`#ffe14d`) memunculkan hook *"Gigit sekali, susah berhenti."* dan lencana `HALAL`, `PIRT DINKES`, `SEJAK 2017`.
3. **Counter-Scrolling Kinetic Tapes:** Dua pita diagonal kuning & oranye yang bergerak berlawanan arah seiring scroll.
4. **Bab 2 — Cerita UMKM Cimoring (`#cerita`):** Kisah singkat dapur keluarga Purwokerto sejak 2017, legalitas Halal & PIRT, serta alasan sistem *pre-order* langsung tanpa komisi platform.
5. **Bab 3 — Galeri Horizontal 6 Rasa (`#varian`) + Click-Origin Circular Detail Overlay:**
   - 6 varian rasa dengan foto studio asli:
     1. **Original** (Gurih klasik bawang putih & ketumbar, Level Pedas 0/5)
     2. **Balado** (Cabai merah balado manis pedas khas Nusantara, Level Pedas 3/5)
     3. **Jagung Manis** (Aroma jagung bakar manis gurih, Level Pedas 0/5)
     4. **Pedas Asin** (Pedas gurih seimbang yang nagih, Level Pedas 2/5)
     5. **BBQ** (Bumbu panggang smoky gurih dengan lada halus, Level Pedas 1/5)
     6. **Extra Pedas** (Cabai rawit merah menyala untuk pencinta pedas, Level Pedas 5/5)
   - 3 ukuran kemasan & harga seragam (mengacu poster promosi resmi):
     - **180 g** — **Rp13.000** (`13K`)
     - **200 g** — **Rp16.000** (`16K`)
     - **250 g** — **Rp19.000** (`19K`)
   - Klik kartu rasa mana pun membuka overlay detail layar penuh dengan transisi `clip-path: circle(150% at var(--x) var(--y))` dari titik klik, lengkap dengan foto, deskripsi rasa, daftar harga, dan tombol **"Buat Draft WA Rasa Ini"**.
6. **Bab 4 — Roda Putar Interaktif (`#putar` — "Bingung? Putar."):**
   - Roda 6 potongan dengan warna & nama rasa tercetak jelas, berputar mulus secara acak, lalu menawarkan tombol cepat untuk memilih rasa hasil putaran ke form draft WA.
7. **Bab 5 — Alur Pre-Order & COD (`#cara-pesan`):**
   - 4 langkah ringkas: `01` Pilih Rasa & Ukuran -> `02` Kirim Draft & Tanya Stok di WA Admin -> `03` Tim Ambil Produk Fresh dari UMKM Cimoring -> `04` Serah Terima & Bayar Tunai (COD).
8. **Bab 6 — Contact & Interactive WhatsApp Draft Builder (`#kontak`):**
   - Form interaktif di halaman utama (bukan checkout): pilih 1 atau lebih rasa, pilih ukuran (`180g`/`200g`/`250g`), atur jumlah bungkus, isi nama & catatan lokasi COD (opsional, contoh: *Area Kampus UMP Purwokerto*).
   - Pratinjau teks pesan WhatsApp secara real-time yang menanyakan ketersediaan stok + menyertakan detail draft pre-order.
   - Tombol **"Kirim Draft & Tanya Stok ke WA"** mengarahkan ke `https://wa.me/6287825056812?text=...`, dilengkapi tombol salin pesan dan tautan Instagram `@cimoringsolid`.
9. **Footer Bersih:** Wordmark `CIMOFOOD`, identitas Purwokerto, legalitas Halal & PIRT, tautan WhatsApp & Instagram `@cimoringsolid`.

## 3. Kontak Resmi & Aset
- **WhatsApp Admin:** `+62 878-2505-6812` (`https://wa.me/6287825056812`)
- **Instagram:** `@cimoringsolid` (`https://instagram.com/cimoringsolid`)
- **Foto Produk:** `public/images/hero-cimoring.jpg` + 6 foto studio rasa (`cimoring-original.jpg`, `cimoring-balado.jpg`, `cimoring-jagung-manis.jpg`, `cimoring-balado-asin.jpg`, `cimoring-barbecue.jpg`, `cimoring-pedas.jpg`).

## 4. Stack Teknis
- **Framework:** Next.js 16 (App Router, static output friendly untuk `@netlify/plugin-nextjs`) + React 19 + Tailwind CSS v4.
- **Animasi & Smooth Scroll:** `lenis` (`lenis/react` + `lenis/dist/lenis.css`), `gsap` + `ScrollTrigger` + `@gsap/react`, `motion` (`motion/react`), `lucide-react`, dan `sonner` (notifikasi ringan saat menyalin draft).
- **Kaidah Anti-Bentrok Animasi:** Lenis memegang smooth scroll; GSAP ScrollTrigger memegang scroll choreography (zoom-through hero, horizontal gallery, marquee scroll scrub); Motion memegang state UI interaktif (tab/chip, preview draft WA, press feedback). Tidak pernah mengontrol elemen yang sama dengan GSAP dan Motion sekaligus.
