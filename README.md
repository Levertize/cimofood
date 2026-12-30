<div align="center">

<a href="https://cimofood.netlify.app">
  <img src="./public/images/cimofood-readme-banner.svg" alt="CimoFood — Keripik Cimoring Purwokerto, Pesta Rasa Sejak 2017" width="100%" />
</a>

<br />
<br />

<p>
  <a href="https://cimofood.netlify.app">
    <img src="https://img.shields.io/badge/LIVE_DEMO-cimofood.netlify.app-FFE14D?style=for-the-badge&logo=netlify&logoColor=1C1710&labelColor=1C1710" alt="Live Demo on Netlify" />
  </a>
  <a href="https://wa.me/6287825056812">
    <img src="https://img.shields.io/badge/WHATSAPP-+62_878--2505--6812-25D366?style=for-the-badge&logo=whatsapp&logoColor=FFFFFF&labelColor=1C1710" alt="WhatsApp Admin CimoFood" />
  </a>
  <a href="https://instagram.com/cimoringsolid">
    <img src="https://img.shields.io/badge/INSTAGRAM-@cimoringsolid-FF6B35?style=for-the-badge&logo=instagram&logoColor=1C1710&labelColor=1C1710" alt="Instagram @cimoringsolid" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=FFFFFF" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=FFFFFF" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/GSAP_ScrollTrigger-88CE02?style=for-the-badge&logo=greensock&logoColor=1C1710" alt="GSAP ScrollTrigger" />
  <img src="https://img.shields.io/badge/Lenis-1D3FD6?style=for-the-badge&logoColor=FFE14D" alt="Lenis Smooth Scroll" />
  <img src="https://img.shields.io/badge/Motion-FFE14D?style=for-the-badge&logo=framer&logoColor=1C1710" alt="Motion" />
  <img src="https://img.shields.io/badge/Lucide-FF6B35?style=for-the-badge&logo=lucide&logoColor=1C1710" alt="Lucide Icons" />
  <img src="https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=1C1710" alt="Netlify" />
</p>

<p>
  Product showcase web untuk <strong>CimoFood</strong>, reseller resmi <strong>Keripik Cimoring (UMKM Purwokerto sejak 2017)</strong> yang bersertifikat Halal dan berizin PIRT Dinkes.<br />
  <sub>Proyek UAS Kewirausahaan Berbasis Program Studi • Kelompok 2 Teknik Informatika, Universitas Muhammadiyah Purwokerto (2026)</sub>
</p>

<p>
  <a href="#alur-pemesanan">Alur Pemesanan</a> ·
  <a href="#varian-rasa--harga">Varian Rasa</a> ·
  <a href="#fitur--interaksi">Fitur &amp; Interaksi</a> ·
  <a href="#design-system">Design System</a> ·
  <a href="#menjalankan-di-lokal">Setup Lokal</a>
</p>

</div>

---

## Alur Pemesanan

Website ini dibangun murni sebagai **product showcase** tanpa keranjang belanja, checkout, login, atau database transaksi. Seluruh konfirmasi stok dan pembayaran COD berlangsung langsung di WhatsApp Admin.

```mermaid
flowchart LR
    A["Zoom Hero"] --> B["Cerita UMKM 2017"]
    B --> C["Galeri 6 Rasa"]
    C --> D["Roda Putar Rasa"]
    D --> E["Alur Pre-Order & COD"]
    E --> F["Draft WA Builder"]
    F --> G["WhatsApp Admin (+62 878-2505-6812)"]
```

---

## Varian Rasa & Harga

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./public/images/cimoring-original.jpg" alt="Keripik Cimoring Original" width="240" /><br />
      <strong>01. Original</strong><br />
      <sub>Gurih Klasik · Pedas 0/5</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/images/cimoring-balado.jpg" alt="Keripik Cimoring Balado" width="240" /><br />
      <strong>02. Balado</strong><br />
      <sub>Manis Pedas · Pedas 3/5</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/images/cimoring-jagung-manis.jpg" alt="Keripik Cimoring Jagung Manis" width="240" /><br />
      <strong>03. Jagung Manis</strong><br />
      <sub>Manis Gurih · Pedas 0/5</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="./public/images/cimoring-balado-asin.jpg" alt="Keripik Cimoring Pedas Asin" width="240" /><br />
      <strong>04. Pedas Asin</strong><br />
      <sub>Gurih Pedas · Pedas 2/5</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/images/cimoring-barbecue.jpg" alt="Keripik Cimoring BBQ" width="240" /><br />
      <strong>05. BBQ</strong><br />
      <sub>Smoky Gurih · Pedas 1/5</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/images/cimoring-pedas.jpg" alt="Keripik Cimoring Extra Pedas" width="240" /><br />
      <strong>06. Extra Pedas</strong><br />
      <sub>Cabai Rawit · Pedas 5/5</sub>
    </td>
  </tr>
</table>

| Ukuran Kemasan | Harga | Keterangan |
| :---: | :---: | :--- |
| **180 g** | `Rp13.000` (13K) | Porsi Solo — pas buat ngemil santai sendiri |
| **200 g** | `Rp16.000` (16K) | Paling Laris — ukuran favorit mahasiswa |
| **250 g** | `Rp19.000` (19K) | Porsi Ramean — cocok buat dibagi bareng teman atau keluarga |

---

## Fitur & Interaksi

| Bagian | Komponen | Ringkasan |
| :--- | :--- | :--- |
| **Zoom Hero** | `ZoomHero.jsx` | Teks `CIMORING` membesar mengikuti scroll, lalu beralih ke latar kuning memunculkan *"Gigit sekali, susah berhenti."* |
| **Pita Marquee** | `KineticTapes.jsx` | Dua pita diagonal bergerak berlawanan arah seiring scroll. |
| **Cerita UMKM** | `StorySection.jsx` | Bingkai Polaroid dengan pushpin 3D (berayun saat masuk dan di-hover), selotip, klip kertas SVG, stiker `SEJAK 2017`, efek ketik mengikuti scroll, coretan stabilo, counter `2010 -> 2017`, stempel `RESMI`, dan 3 kartu catatan tempel. |
| **Galeri 6 Rasa** | `FlavorShowcase.jsx` | Galeri horizontal *pinned* di desktop (swipe rail di mobile). Klik kartu membuka modal detail `clip-path: circle(...)` dari koordinat klik dengan tombol langsung isi draft WA. |
| **Roda Putar** | `FlavorWheel.jsx` | Roda SVG 6 potongan warna yang mengacak rasa, meredupkan potongan lain, menampilkan foto rasa di hub tengah, memicu confetti, dan mengisi 1 rasa terpilih ke form WA. |
| **Alur Pre-Order** | `OrderFlowSection.jsx` | Gunting SVG dua bilah menggunting garis putus-putus keempat kartu langkah; potongan kupon jatuh menabrak badge dan judul `#kontak` dengan efek benturan elastis lalu memantul keluar. |
| **Draft WA Builder** | `WhatsAppBuilder.jsx` | Pilih satu atau lebih rasa, ukuran, jumlah, nama, dan catatan lokasi COD untuk menghasilkan preview pesan tanya stok otomatis yang langsung mengarah ke `wa.me/6287825056812`. |
| **Light / Dark Mode** | `FloatingHeader.jsx` | Toggle tema Pop Cobalt (Light) dan Midnight Cobalt (Dark) tersimpan di `localStorage` dan menghormati `prefers-reduced-motion`. |

---

## Design System

<p>
  <img src="https://img.shields.io/badge/Cobalt_Blue-%231D3FD6-1D3FD6?style=flat-square&labelColor=1C1710" alt="Cobalt Blue" />
  <img src="https://img.shields.io/badge/Butter_Yellow-%23FFE14D-FFE14D?style=flat-square&labelColor=1C1710" alt="Butter Yellow" />
  <img src="https://img.shields.io/badge/Chili_Orange-%23FF6B35-FF6B35?style=flat-square&labelColor=1C1710" alt="Chili Orange" />
  <img src="https://img.shields.io/badge/Espresso_Ink-%231C1710-1C1710?style=flat-square&labelColor=FFE14D" alt="Espresso Ink" />
  <img src="https://img.shields.io/badge/Midnight_Dark-%230D132E-0D132E?style=flat-square&labelColor=1C1710" alt="Midnight Dark" />
</p>

- **Tipografi:** `Unbounded` untuk display, heading, tombol, dan angka harga; `Plus Jakarta Sans` untuk paragraf dan form.
- **Dokumentasi:** [`docs/SPEC.md`](./docs/SPEC.md) · [`docs/DESIGN.md`](./docs/DESIGN.md) · [`docs/TASKS.md`](./docs/TASKS.md)

---

## Menjalankan di Lokal

Membutuhkan **Node.js 20+**:

```bash
git clone https://github.com/Levertize/cimofood.git
cd cimofood
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

```bash
npm run lint    # Cek ESLint
npm run build   # Build produksi (Static Prerendered)
npm run start   # Jalankan hasil build secara lokal
```

<details>
<summary><strong>Struktur Folder</strong></summary>

```text
cimofood/
├── docs/
│   ├── SPEC.md                 # Spesifikasi produk & cakupan fitur
│   ├── DESIGN.md               # Design system, palet warna, tipografi & motion
│   └── TASKS.md                # Progres pengerjaan & catatan QA
├── public/images/
│   ├── cimofood-readme-banner.svg
│   ├── hero-cimoring.jpg
│   └── cimoring-*.jpg          # 6 foto studio varian rasa
├── src/
│   ├── app/
│   │   ├── layout.js           # Root layout, Google Fonts, Lenis & Toaster
│   │   ├── page.js             # Halaman utama Product Showcase
│   │   └── showcase.css        # Token Light/Dark & komponen Pop-Brutalist
│   ├── components/
│   │   ├── FloatingHeader.jsx
│   │   ├── ZoomHero.jsx
│   │   ├── KineticTapes.jsx
│   │   ├── StorySection.jsx
│   │   ├── FlavorShowcase.jsx
│   │   ├── FlavorWheel.jsx
│   │   ├── OrderFlowSection.jsx
│   │   ├── WhatsAppBuilder.jsx
│   │   ├── ShowcaseFooter.jsx
│   │   ├── ShowcaseClient.jsx
│   │   ├── SmoothScroll.jsx
│   │   └── AppToaster.jsx
│   ├── data/cimoring.js        # Data brand, 6 rasa, 3 ukuran & langkah COD
│   └── lib/whatsapp.js         # Builder teks tanya stok & URL wa.me
├── netlify.toml                # Konfigurasi build & plugin Netlify Next.js
└── next.config.mjs             # Konfigurasi Turbopack Tailwind v4
```

</details>

---

## Tim Pengembang

Kelompok 2 — Program Studi Teknik Informatika, Fakultas Teknik dan Sains, Universitas Muhammadiyah Purwokerto (2026).  
Dosen Pengampu: **Achmad Fauzan, S.Kom., M.Cs.**

| No | Nama Anggota | NIM |
| :-: | :--- | :---: |
| 1 | Muhammad Auliya Hilmy | `2403040194` |
| 2 | Hilmy Nuhaqe Hanifudin | `2403040184` |
| 3 | Iqbal Dwi Ganjar Saefullah | `2403040029` |
| 4 | Andika Candra Wijaya | `2403040022` |
| 5 | Muhammad Azi Wuldisafriyan | `2403040191` |
| 6 | Abirama Rizky Prayoga | `2403040193` |
