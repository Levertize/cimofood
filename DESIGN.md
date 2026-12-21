# CimoFood Design Direction (`DESIGN.md`)

## Identity & Mood
- **Product:** CimoFood, website etalase dan pemesanan resmi untuk produk keripik **UMKM Cimoring** (produksi mandiri sejak 2017, berizin PIRT dan bersertifikat Halal).
- **Visual Direction:** Bersih & Terpercaya (*Modern Oleh-Oleh*). Latar hangat bernuansa kertas kemasan bersih dengan teks kontras tinggi, foto produk Cimoring berukuran besar, satu aksen cabai merah yang tegas untuk ajakan beli, dan hijau tua untuk penanda kehalalan, keaslian PIRT, serta status aman.
- **Target Audience:** Pembeli eceran area Purwokerto (COD) dan luar kota/luar provinsi (via Shopee), pembeli hampers musiman, calon reseller kecil, serta admin/pemilik usaha di laptop maupun HP.
- **Identity Motif:** Garis bingkai tipis tegas berpadu sudut membulat terukur (terinspirasi kemasan kantong camilan yang tersegel rapi) dan penekanan angka harga `tabular-nums` yang jujur tanpa biaya tersembunyi.

## Dials
- **Dial (Landing Page `/`):** `ENERGY 2 / RHYTHM 3 / MOTION 3`
  - **ENERGY 2 (Balanced):** Percaya diri, hangat untuk kuliner, tidak kaku dan tidak berisik.
  - **RHYTHM 3 (Varied):** Komposisi antar-bagian berubah secara sengaja (hero asimetris terbuka, pita fakta berjeda, etalase varian berbasis foto asli, scrollytelling SOP kemasan 4 lapis sebagai *focal moment*, alur order 5 tahap dengan mikro-koreografi tuntas, dan blok reseller + hampers berpasangan).
  - **MOTION 3 (Full Motion, landing only):** Satu ekosistem **Motion** (`motion/react` + pola Motion Primitives & Animate UI tokens) dengan `useScroll`, `useSpring`, `useTransform`, `AnimatePresence`, `layoutId`, dan `SlidingRupiah`. Scrollytelling sticky aktif di desktop `lg:` (`>= 1024px`) dengan jarak ringkas; mobile & tablet (`< 1024px`) langsung interaktif berbasis tab tanpa menahan scroll.
- **Dial (Area Belanja & Dasbor Admin):** `ENERGY 1 / RHYTHM 2 / MOTION 1`
  - Halaman `/katalog`, `/checkout`, `/cek-pesanan`, dan `/admin` membatasi animasi pada feedback fokus/tekan/transisi ringan agar transaksi dan pengelolaan tabel berjalan cepat.

## Color Palette (Teruji Kontras WCAG AA)
Dibatasi 2 warna inti merek + 1 warna aksen + netral hangat (`R-29`), berfungsi penuh di mode Terang & Gelap (`R-21`, `R-34`):

- **Light Mode Neutrals:**
  - Canvas Utama (Alabaster Hangat): `#FAF8F4`
  - Surface Kartu & Input: `#FFFFFF`
  - Surface Sekunder (Warm Sand): `#F2EDE4`
  - Teks Utama (Warm Espresso Black): `#171614` (`17.05:1` di `#FAF8F4`)
  - Teks Sekunder (Warm Stone): `#57534E` (`7.19:1` di `#FAF8F4`, `6.54:1` di `#F2EDE4`)
  - Batas Komponen Aktif (`>= 3:1` non-text): `#857D71`
  - Garis Pemisah Halus: `#E5DEC9`
- **Dark Mode Neutrals (`html[data-theme="dark"]`):**
  - Canvas Utama: `#121110`, Surface Kartu: `#1C1A17`, Surface Sekunder: `#25221E`
  - Teks Utama: `#F5F2EB`, Teks Sekunder: `#B5ADA2` (`8.50:1` di `#121110`, `7.82:1` di `#1C1A17`)
  - Aksen teks aman kontras: hijau `#6EE7B7` (`11.39:1`), cabai `#F87171` (`6.28:1`), amber `#F59E0B` (`7.37:1`).
- **Core Brand Colors (2 Inti):**
  - **Halal Forest (`#1F4E3D` / dark `#245C48`):** Penanda kepercayaan PIRT/Halal dan status sukses.
  - **Golden Crunch (`#B45309` / `#9A4206` teks terang / `#F59E0B` teks gelap):** Penanda kemasan kraft dan status menunggu konfirmasi.
- **Deliberate Single Accent (1 Aksen):**
  - **Chili Terracotta (`#C83E2B` untuk CTA teks putih `5.02:1`; `#B33220` untuk hover & teks aksen terang):** Khusus untuk CTA pembelian utama, progres scroll, dan sorotan rasa aktif.
- **Theme Mode:** Mendukung Light (default) dan Dark toggle dengan transisi View Transition yang menghormati `prefers-reduced-motion`.

## Typography (`R-06`)
- **Display / Headings:** **`Fraunces`** (`next/font/google`). Serif modern hangat yang merefleksikan camilan tradisional sejak 2017 dalam balutan rapi.
- **Body, Form, & UI Tables:** **`Plus Jakarta Sans`** (`next/font/google`) dengan `tabular-nums` pada nominal Rupiah, berat gram, dan kode pesanan.

## Surface, Radius, Shadow & Motion Discipline
- **Border Radius (`R-11`):** `rounded-md` (6px) untuk input dan kontrol sekunder, `rounded-xl` (12px) untuk kartu informasi/foto dalam panel, `rounded-2xl` (16px) untuk wadah utama seksi, `rounded-full` untuk CTA utama, tab aktif, dan penanda status kecil.
- **Shadow & Glass (`R-10`, `R-12`, `R-13`):** Elemen duduk rata dengan kontras permukaan & border tipis. Backdrop blur dibatasi pada header lengket dan overlay modal saja; tanpa glow dekoratif.
- **Motion Rules (`R-19`, `R-39`, `R-40`):**
  - Satu mesin animasi (`motion/react`) dengan `<MotionConfig reducedMotion="user">` dan token terpusat di `src/lib/motion-tokens.js`.
  - Hanya menganimasikan `transform`, `opacity`, `filter` ringan (`<= 5px`), `clip-path`, dan `pathLength` SVG.
  - Press feedback memakai `scale(0.97)` pada `SPRING.press`; kontrol tidak membesar saat hover.
  - Tanpa animasi loop tanpa kontrol jeda; pita fakta menyediakan tombol Jeda/Putar dan otomatis berhenti saat off-screen atau tab tidak aktif.
  - Gambar hero dimuat sebagai `<img>` dengan `width`/`height` eksplisit dan `fetchPriority="high"` tanpa lazy loading.

## Asset Status (`R-23`, `R-38`)
- Foto studio hero, 5 foto varian rasa, foto hampers, dan gambar QRIS statis **TOKO ANDREAS** sudah terpasang di `public/images/`.
- Slot varian ke-6 dan nomor registrasi mitra yang belum diisi tetap memakai label jujur tanpa angka fiktif.
