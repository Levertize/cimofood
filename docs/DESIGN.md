# CimoFood Product Showcase — Design System (`docs/DESIGN.md`)

## 1. Design Philosophy & Art Direction
- **Konsep Visual:** **Pop-Poster Neo-Brutalist Kuliner** (*"Cimoring, pesta rasa"*). Mengambil DNA penuh dari referensi HTML user: warna primer biru kobalt elektrik yang berani, kuning mentega dan oranye cabai yang menggugah selera, garis bingkai tinta hitam tegas, hard offset shadow, serta tipografi display lebar yang memikat.
- **Keseimbangan Foto & Grafis:** Foto studio keripik Cimoring asli yang hangat dibingkai rapat di dalam frame brutalist ber-border tebal (`4px solid #1c1710`) sehingga kehangatan tekstur keripik justru makin menonjol kontras di atas warna pop.

## 2. Color Palette (HEX Eksak — Light & Dark Mode)

### Light Mode — Pop Cobalt (Default)
- **Canvas Utama (Cobalt Blue):** `#1D3FD6`
- **Canvas Sekunder / Reveal (Butter Yellow):** `#FFE14D`
- **Surface Kartu Alternatif (Chili Orange):** `#FF6B35`
- **Surface Bersih (Warm Cream):** `#FFFDF5`
- **Tinta / Border / Hard Shadow (Espresso Ink):** `#1C1710`
- **Teks di atas Cobalt:** `#FFFFFF` (kontras `> 8.5:1`)
- **Teks di atas Kuning / Oranye / Cream:** `#1C1710` (kontras `> 12:1` di kuning & cream; `> 7.5:1` di `#FF8552`/`#FF6B35` teks tebal besar)
- **Aksen Halal / Sukses (Pandan Green):** `#16A34A` (latar badge `#DCFCE7`, teks `#14532D`)

### Dark Mode — Midnight Cobalt (`html[data-theme="dark"]`)
- **Canvas Utama (Midnight Indigo):** `#0D132E`
- **Surface Panel (Deep Navy Ink):** `#161E42`
- **Surface Kartu Gelap (Elevated Slate-Navy):** `#1E2854`
- **Teks Utama:** `#FFFDF5`
- **Teks Sekunder:** `#CBD5E1`
- **Border / Offset Shadow:** `#070A1A` dengan aksen garis `#FFE14D` pada kartu pilihan aktif
- **Aksen Tetap Menyala:** Butter Yellow `#FFE14D`, Chili Orange `#FF6B35`, Lime Mint `#4ADE80`

### Palet 6 Potongan Rasa (Roda Putar & Modal Detail)
1. **Original:** `#FFE14D` (Butter Yellow, teks `#1C1710`)
2. **Balado:** `#E8321C` (Red Balado, teks `#FFFFFF`)
3. **Jagung Manis:** `#FFB000` (Sweet Corn Gold, teks `#1C1710`)
4. **Pedas Asin:** `#FF6B35` (Chili Orange, teks `#1C1710`)
5. **BBQ:** `#8A3B1E` (Smoky BBQ Brown, teks `#FFFFFF`)
6. **Extra Pedas:** `#B50F2A` (Crimson Rawit, teks `#FFFFFF`)

## 3. Typography & Font Pairing
- **Display, Headings, Angka Harga, Marquee, Tombol:** **`Unbounded`** (`next/font/google`, weights `400`, `700`, `900`). Line-height ketat (`1.0`–`1.15`) untuk headline poster.
- **Body Storytelling, Deskripsi Rasa, Form & Preview WA:** **`Plus Jakarta Sans`** (`next/font/google`, weights `400`, `500`, `600`, `700`) dengan `tabular-nums` pada angka harga, gramasi, dan jumlah bungkus.

## 4. Spacing, Radius, Borders & Shadows
- **Border Tebal Konsisten:** `3px` (kontrol kecil/chip/input), `4px` (tombol/panel), `5px`–`6px` (kartu galeri rasa & roda putar).
- **Radius:** Tajam-terkurasi: `0px` sampai `12px` (`rounded-none` / `rounded-xl`) agar nuansa poster pop tetap autentik, `rounded-full` khusus roda putar dan lencana bulat.
- **Hard Offset Shadow:**
  - Kecil (chip/tombol): `4px 4px 0 var(--ink)` (aktif/press: `translate(2px, 2px)` + `2px 2px 0 var(--ink)`).
  - Sedang (panel/kartu): `8px 8px 0 var(--ink)`.
  - Besar (kartu galeri horizontal): `12px 12px 0 var(--ink)`.

## 5. Button Variants & Interaction States
- **Primary (`btn-pop-yellow`):** Latar `#FFE14D`, teks `#1C1710`, border `4px solid #1C1710`, shadow `6px 6px 0 #1C1710`. Hover menggeser sedikit ke atas kiri (`-2px, -2px`, shadow `8px 8px 0`), active menekan masuk (`3px, 3px`, shadow `2px 2px 0`).
- **Secondary (`btn-pop-white`):** Latar `#FFFDF5`, teks `#1C1710`, border `3px solid #1C1710`, shadow `4px 4px 0 #1C1710`.
- **Accent (`btn-pop-orange`):** Latar `#FF6B35`, teks `#1C1710`, border `4px solid #1C1710`, shadow `6px 6px 0 #1C1710`.
- **Focus Visible:** Ring kuning kontras `3px solid #FFE14D` dengan `outline-offset: 3px`.

## 6. Motion Architecture
- **Smooth Scroll:** `<ReactLenis root options={{ lerp: 0.08, smoothWheel: true, anchors: true }} />` disinkronkan 1:1 ke `ScrollTrigger.update` (tanpa double RAF driver).
- **Scroll Choreography (GSAP ScrollTrigger + `useGSAP`):**
  1. `#zoom` (280vh sticky): scale `CIMORING` 1 -> 28x, fade out pada 70% progress, latar berubah mulus dari Cobalt ke `#FFE14D`, lalu reveal headline punchline + badge Halal/PIRT.
  2. `.tape` marquee: dua pita berlawanan arah bergerak proporsional terhadap scroll.
  3. `#varian` horizontal showcase (desktop `>= 768px` pinned horizontal scroll dengan `ease: "none"`; mobile `< 768px` swipeable snap rail / smooth horizontal scroll agar tidak mengunci layar kecil terlalu panjang).
  4. Reveal halus per-section pada Cerita UMKM, Alur COD, dan Contact Builder.
- **Click-Origin Modal (`#det`):** `clip-path: circle(0 at var(--x) var(--y))` -> `circle(150% at var(--x) var(--y))`, memanggil `lenis.stop()` saat terbuka dan `lenis.start()` saat tertutup.
- **Reduced Motion:** Menghormati `prefers-reduced-motion: reduce` (menonaktifkan zoom ekstrem, scrub pita, dan menginstankan transisi modal).

## 7. Responsive & Accessibility
- **Desktop (`1440px`) & Mobile (`390px`):** Nol horizontal overflow (`overflow-x: clip` pada wrapper tanpa merusak `position: sticky`), tap target minimal `44x44px`, seluruh dialog dan tombol roda dapat dioperasikan via keyboard (`Tab`, `Enter`, `Space`, `Escape`), dan label ARIA pada roda putar (`aria-live="polite"`) serta dialog detail (`role="dialog"`, `aria-modal="true"`).
