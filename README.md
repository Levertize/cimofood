# CimoFood — Keripik Cimoring Purwokerto (Product Showcase)

Website **Product Showcase** interaktif bergaya *Pop-Poster Neo-Brutalist* untuk **CimoFood**, usaha reseller resmi **Keripik Cimoring** dari **UMKM Cimoring** (usaha keluarga Purwokerto sejak 2017, bersertifikat **Halal** dan berizin **PIRT Dinkes**).

Proyek ini dibuat untuk presentasi UAS mata kuliah **Kewirausahaan Berbasis Program Studi** — Kelompok 2, Program Studi Teknik Informatika, Fakultas Teknik dan Sains, Universitas Muhammadiyah Purwokerto (2026).

- **Live Demo:** [https://cimofood.netlify.app](https://cimofood.netlify.app)
- **Instagram:** [@cimoringsolid](https://instagram.com/cimoringsolid)
- **WhatsApp Admin:** [+62 878-2505-6812](https://wa.me/6287825056812)

---

## Konsep & Alur Pemesanan

Website ini sengaja dirancang murni sebagai **etalase interaktif (*product showcase*)**—tanpa keranjang belanja, tanpa checkout web, tanpa login, dan tanpa database transaksi:

1. Pengunjung mengeksplorasi cerita UMKM Cimoring, 6 varian rasa, dan 3 pilihan ukuran kemasan.
2. Pengunjung menyusun **draft pre-order** langsung di website (bisa dipilih manual, lewat modal detail rasa, atau diacak lewat Roda Rasa).
3. Klik tombol kirim akan langsung mengarahkan ke **WhatsApp Admin (`+62 878-2505-6812`)** berisi pesan otomatis yang menanyakan **ketersediaan stok** sekaligus detail draft pre-order.
4. Konfirmasi stok, jadwal pengambilan produk segar dari produsen, dan pembayaran **COD (tunai saat barang diterima)** dilakukan langsung melalui WhatsApp.

---

## Fitur Utama & Animasi Storytelling

- **Zoom-Through Typographic Hero:** Teks `CIMORING` membesar menembus layar seiring scroll lalu bertransisi mulus ke latar kuning memunculkan headline *"Gigit sekali, susah berhenti."*
- **Kinetic Counter-Scrolling Tapes:** Dua pita miring diagonal yang bergerak berlawanan mengikuti guliran halaman.
- **Cerita UMKM Cimoring (`#cerita`):** Bingkai foto Polaroid yang tertancap *pushpin* 3D (berayun pendulum saat masuk & di-hover), selotip washi, klip kertas SVG, stiker `SEJAK 2017` parallax, efek **mesin ketik mengikuti scroll**, coretan **stabilo otomatis**, counter `2010 → 2017`, stempel `RESMI ✓`, dan 3 kartu catatan tempel.
- **Galeri Horizontal 6 Rasa + Modal Clip-Path (`#varian`):** Galeri geser horizontal di desktop (swipe rail di mobile) berisi 6 foto studio produk asli. Klik kartu mana pun memunculkan overlay detail mekar melingkar tepat dari titik klik (`clip-path: circle(...)`) lengkap dengan shortcut ke draft WhatsApp.
- **Roda Putar Rasa Interaktif (`#putar`):** Roda SVG 6 potongan warna yang mengacak rasa, menyalakan potongan pemenang, menampilkan foto rasa di hub tengah, memicu ledakan confetti pop-brutalist, dan langsung mengisi draft WhatsApp sesuai rasa terpilih.
- **Animasi Gunting SVG & Physics Kupon (`#cara-pesan` → `#kontak`):** Gunting SVG dua bilah menggunting garis putus-putus keempat kartu langkah pre-order saat di-scroll; potongan kupon yang terlepas jatuh menabrak badge dan judul `#kontak` dengan efek benturan elastis sebelum memantul keluar.
- **Interactive WhatsApp Draft Builder (`#kontak`):** Pemilih multi-rasa, 3 ukuran kemasan, jumlah bungkus, estimasi total, nama & catatan lokasi COD opsional, pratinjau pesan real-time, tombol salin teks, dan redirect langsung ke `wa.me`.
- **Light & Dark Mode Toggle:** Mendukung tema default *Pop Cobalt* (`#1D3FD6`) dan *Midnight Cobalt* (`#0D132E`) dengan kontras tinggi.

---

## Daftar Varian Rasa & Ukuran Kemasan

| Varian Rasa | Karakter | Level Pedas |
| :--- | :--- | :---: |
| **Original** | Gurih klasik bawang putih & ketumbar | 0 / 5 |
| **Balado** | Cabai merah balado manis pedas khas Nusantara | 3 / 5 |
| **Jagung Manis** | Aroma jagung bakar manis gurih tanpa pedas | 0 / 5 |
| **Pedas Asin** | Cabai giling seimbang dengan gurih asin renyah | 2 / 5 |
| **BBQ** | Bumbu panggang smoky gurih dengan sentuhan lada | 1 / 5 |
| **Extra Pedas** | Ledakan cabai rawit merah untuk pencinta pedas | 5 / 5 |

**Pilihan Ukuran Kemasan:**
- **180 g** — `Rp13.000` *(Porsi Solo)*
- **200 g** — `Rp16.000` *(Paling Laris)*
- **250 g** — `Rp19.000` *(Porsi Ramean)*

---

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org) (App Router, Static Prerendered) + React 19
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com) (`@tailwindcss/turbopack`)
- **Typography:** `Unbounded` & `Plus Jakarta Sans` via `next/font/google`
- **Smooth Scroll & Animasi:** [Lenis](https://github.com/darkroomengineering/lenis), [GSAP + ScrollTrigger](https://gsap.com) (`@gsap/react`), [Motion](https://motion.dev)
- **Ikon & Notifikasi:** `lucide-react`, `sonner`
- **Hosting:** [Netlify](https://www.netlify.com) (`@netlify/plugin-nextjs`)

---

## Struktur Proyek

```text
cimofood/
├── docs/
│   ├── SPEC.md                 # Spesifikasi produk & cakupan fitur
│   ├── DESIGN.md               # Design system, palet warna, tipografi & motion
│   └── TASKS.md                # Daftar progres pengerjaan
├── public/images/              # Foto studio hero & 6 varian rasa Cimoring
├── src/
│   ├── app/
│   │   ├── layout.js           # Root layout, font pairing, Lenis & Toaster
│   │   ├── page.js             # Entry halaman showcase
│   │   └── showcase.css        # Design tokens Light/Dark & utilitas brutalist
│   ├── components/
│   │   ├── FloatingHeader.jsx  # Header navigasi, toggle tema & CTA WA
│   │   ├── ZoomHero.jsx        # Hero zoom-through CIMORING
│   │   ├── KineticTapes.jsx    # Pita marquee miring counter-scroll
│   │   ├── StorySection.jsx    # Cerita UMKM, Polaroid pushpin, typewriter & stabilo
│   │   ├── FlavorShowcase.jsx  # Galeri horizontal 6 rasa & modal clip-path
│   │   ├── FlavorWheel.jsx     # Roda putar SVG 6 rasa + confetti burst
│   │   ├── OrderFlowSection.jsx# Alur pre-order + animasi gunting SVG & physics kupon
│   │   ├── WhatsAppBuilder.jsx # Form draft pre-order & live preview WA
│   │   ├── ShowcaseFooter.jsx  # Footer & tombol kembali ke atas
│   │   ├── ShowcaseClient.jsx  # Pengelola state rasa & transisi ke form WA
│   │   ├── SmoothScroll.jsx    # Sinkronisasi Lenis <-> GSAP ScrollTrigger
│   │   └── AppToaster.jsx      # Toast notifikasi Sonner
│   ├── data/
│   │   └── cimoring.js         # Data brand, 6 rasa, 3 ukuran & langkah pre-order
│   └── lib/
│       └── whatsapp.js         # Generator teks draft tanya stok & URL wa.me
├── netlify.toml                # Konfigurasi build & plugin Netlify Next.js
└── next.config.mjs             # Konfigurasi Turbopack Tailwind v4
```

---

## Menjalankan di Lokal

Pastikan **Node.js 20+** sudah terpasang, lalu jalankan:

```bash
# 1. Install dependensi
npm install

# 2. Jalankan server pengembangan
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

Perintah lain yang tersedia:

```bash
# Cek ESLint
npm run lint

# Build produksi
npm run build

# Jalankan hasil build produksi secara lokal
npm run start
```

---

## Tim Pengembang (Kelompok 2 — Teknik Informatika UMP)

Dosen Pengampu: **Achmad Fauzan, S.Kom., M.Cs.**

1. Muhammad Auliya Hilmy (`2403040194`)
2. Hilmy Nuhaqe Hanifudin (`2403040184`)
3. Iqbal Dwi Ganjar Saefullah (`2403040029`)
4. Andika Candra Wijaya (`2403040022`)
5. Muhammad Azi Wuldisafriyan (`2403040191`)
6. Abirama Rizky Prayoga (`2403040193`)
