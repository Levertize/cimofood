# CimoFood Design Direction (`DESIGN.md`)

## Identity & Core Principle
- **Product:** CimoFood, etalase dan pemesanan digital resmi keripik **UMKM Cimoring** (produksi mandiri Purwokerto sejak 2017, bersertifikat Halal & izin PIRT Dinkes, dikelola Kelompok 2 Teknik Informatika UMP).
- **Visual Direction:** **Editorial Kuliner Hangat** (*Modern Oleh-Oleh*). Latar hangat bernuansa kertas kemasan bersih dengan tipografi editorial tegas, foto produk Cimoring asli yang berbingkai rapi, satu aksen cabai merah untuk CTA utama, dan hijau tua untuk penanda kehalalan, keaslian PIRT, serta status aman.
- **Refinement Rule (CRITICAL):** Pertahankan struktur bagian yang bersih dan proporsional di seluruh halaman utama: Split Hero -> Warm Sand 5-Variant Showcase -> Interactive 2-Column SOP Kemasan 4 Lapis -> Interactive 2-Column Halal Forest 5-Step OrderFlowStage -> Reseller & Hampers Closing Spread -> Clean 3-Column Footer. Jangan ganti `OrderFlowStage` interaktif 2 kolom dengan strip statis, dan jangan padatkan 5 varian menjadi strip 5 kolom sempit.
- **Target Audience:** Pembeli eceran area Purwokerto (COD) dan luar kota/luar provinsi (via Shopee), pembeli hampers musiman, calon reseller kecil, serta admin/pemilik usaha di laptop maupun HP.

## Dials
- **Dial (Landing Page `/`):** `ENERGY 2 / RHYTHM 3 / MOTION 2`
  - **ENERGY 2 (Editorial Kuliner Hangat):** Percaya diri, hangat untuk kuliner, tenang, dan tidak berisik.
  - **RHYTHM 3 (Varied):** Komposisi antar-bagian berubah secara sengaja (split hero asimetris, etalase 3-atas + 2-bawah pada pita Warm Sand, SOP kemasan 4 lapis 2 kolom interaktif, alur pemesanan 5 tahap di pita Halal Forest, pasangan reseller + hampers, dan footer 3 kolom lega).
  - **MOTION 2 (Refined Motion):** Menggunakan ekosistem `motion/react` dengan `<MotionConfig reducedMotion="user">` dan token terpusat di `src/lib/motion-tokens.js`, dipadukan **Vaul** draggable drawer untuk Keranjang Belanja (bottom sheet dengan handle di mobile `< 768px`, right drawer di desktop `>= 768px`), `@formkit/auto-animate` untuk daftar item keranjang, dan `sonner` untuk notifikasi.
- **Dial (Area Belanja & Dasbor Admin):** `ENERGY 1 / RHYTHM 2 / MOTION 1`
  - Halaman `/katalog`, `/checkout`, `/cek-pesanan`, dan `/admin` membatasi animasi pada feedback fokus/tekan/transisi ringan agar transaksi dan pengelolaan tabel berjalan cepat.

## Color Palette (Locked, WCAG AA Verified)
Dibatasi 2 warna inti merek + 1 warna aksen + netral hangat, berfungsi penuh di mode Terang & Gelap:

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
  - Garis Pemisah Halus: `#2E2A25`, Batas Kontrol: `#787066`
  - Aksen teks aman kontras: hijau `#6EE7B7` (`11.39:1`), cabai `#F87171` (`6.28:1`), amber `#F59E0B` (`7.37:1`).
- **Core Brand Colors (2 Inti):**
  - **Halal Forest (`#1F4E3D` / band `#1F4E3D` / dark `#163329`):** Penanda kepercayaan PIRT/Halal, pita alur order, dan status sukses.
  - **Golden Crunch (`#B45309` / `#9A4206` teks terang / `#F59E0B` teks gelap):** Penanda kemasan kraft, aksen label editorial, dan status menunggu konfirmasi.
- **Deliberate Single Accent (1 Aksen):**
  - **Chili Terracotta (`#C83E2B` untuk CTA teks putih `5.02:1`; `#B33220` untuk hover & teks aksen terang):** Khusus untuk CTA pembelian utama, garis aktif navigasi, dan sorotan rasa aktif.
- **Theme Mode:** Mendukung Light (default) dan Dark toggle dengan transisi View Transition yang menghormati `prefers-reduced-motion`.

## Typography
- **Display / Headings:** **`Fraunces`** (`next/font/google`). Serif editorial hangat dengan hirarki tegas dan aksen italic halus pada kata kunci editorial yang natural.
- **Body, Form, & UI Tables:** **`Plus Jakarta Sans`** (`next/font/google`) dengan `tabular-nums` pada nominal Rupiah, sisa stok, berat gram, jam layanan, dan kode pesanan.

## Targeted Polish & Shell Standards
1. **Calm Editorial Header:** Bar navigasi tenang. Wordmark `CimoFood` di kiri, tautan pusat `Beranda`, `Katalog`, `Pesanan Saya`/`Cek Pesanan` dengan garis bawah halus saat aktif (tanpa kotak abu-abu berat). Kontrol kanan memakai tombol ikon ghost tanpa border untuk Notifikasi & Theme Toggle, tautan teks bersih `Masuk` (tanpa skeleton pill krem saat `authLoading`), dan hanya SATU tombol pill halus berbingkai untuk `Keranjang`.
2. **Vaul Cart Drawer:** Keranjang belanja memakai `Drawer` dari `vaul` (`direction="bottom"` dengan `<Drawer.Handle />` dan tinggi maks `88dvh` di mobile `< 768px`; `direction="right"` selebar `max-w-md` di desktop `>= 768px`), lengkap dengan `<Drawer.Title>` dan `<Drawer.Description>` aksesibel.
3. **Photo & Rail Framing:** Foto studio produk menggunakan helper `.product-photo-frame` agar di Dark Mode memiliki inner hairline ring halus (`rgba(245, 242, 235, 0.08)`) dan filter `brightness(0.95) contrast(1.03)` sehingga menyatu di kartu `#1C1A17`. Carousel horizontal mobile `.rail-scroll` menyembunyikan scrollbar ganda (`scrollbar-width: none` + fallback WebKit).
4. **Hero & Zero Background Doodles:** Split hero asimetris bersih dengan satu subjudul ringkas, pita kepercayaan 3 kolom bergaris tipis (`Halal`, `PIRT Dinkes`, `Tidak melebihi Shopee`), tanpa sketsa wireframe atau doodle latar belakang.
5. **SOP Kemasan 4 Lapis:** Showcase interaktif 2 kolom dengan diagram kemasan artisanal bertipografi `Fraunces` dan bilah status bawah khusus agar label status tidak pernah menumpuk di atas ilustrasi.
6. **Alur Pemesanan (`OrderFlowStage`):** Pertahankan akordeon 5 tahap interaktif di kolom kiri + kartu pratinjau interaktif di kolom kanan pada pita Halal Forest. Seluruh pratinjau memakai mini-UI autentik CimoFood (foto/chip varian nyata, stok & harga real-time, pilihan COD Purwokerto / Luar Kota Shopee, QRIS TOKO ANDREAS, dan kode pesanan `CF-...`), tanpa skeleton bar fiktif.
7. **Reseller, Hampers & Footer:** Hilangkan penomoran berulang `01/02/03` di blok Reseller; padukan dengan kartu Paket Hampers dan Footer 3 kolom di latar `#F2EDE4` (`bg-sand`) dengan padding bawah lega (`pb-16 sm:pb-12`) agar aman dari badge mengambang di mobile `390px`.
8. **Copy Hygiene:** Bahasa Indonesia natural, tanpa em dash, dan tanpa ulasan atau angka rating fiktif.

## Surface, Radius, Shadow & Motion Discipline
- **Border Radius:** `rounded-md` (6px) untuk input dan kontrol sekunder, `rounded-xl` (12px) untuk kartu informasi/foto dalam panel, `rounded-2xl` (16px) untuk wadah utama seksi dan bottom sheet, `rounded-full` untuk CTA utama, tombol keranjang, dan penanda status kecil.
- **Shadow & Glass:** Elemen duduk rata dengan kontras permukaan & garis tipis `border-subtle`. Backdrop blur dibatasi pada header lengket dan overlay drawer saja; tanpa glow dekoratif.
- **Motion Rules:** Hanya menganimasikan `transform`, `opacity`, `filter` ringan (`<= 5px`), `clip-path`, dan `pathLength` SVG. Press feedback memakai `scale(0.97)` pada `SPRING.press`; kontrol tidak membesar saat hover. Gambar hero dimuat sebagai `<img>` dengan `width`/`height` eksplisit dan `fetchPriority="high"` tanpa lazy loading.

## Asset Status
- Foto studio hero, 5 foto varian rasa, foto hampers, dan gambar QRIS statis **TOKO ANDREAS** sudah terpasang di `public/images/`.
- Slot varian ke-6 dan nomor registrasi mitra yang belum diisi tetap memakai label jujur tanpa angka fiktif.
