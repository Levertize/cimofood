"use client";

import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BLUR,
  SPRING,
  TRANSITION,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";

const ORDER_BEATS = [
  {
    id: 0,
    tabLabel: "01 Pilih",
    stepTag: "Tahap 01",
    title: "Pilih Varian & Ukuran",
    desc: "Pilih rasa Cimoring dan ukuran (200 g, 250 g, 500 g, atau bal 2 kg), lalu pilih pengantaran COD area dekat atau luar kota via Shopee.",
    highlightLabel: "Pilihan jalur antar",
    highlightText: "COD Purwokerto & sekitarnya, atau luar kota via Shopee.",
  },
  {
    id: 1,
    tabLabel: "02 Konfirmasi",
    stepTag: "Tahap 02",
    title: "Tanya Stok & Tercatat Pending",
    desc: "Konfirmasi pesanan langsung masuk antrean Pending admin dan membuka chat WhatsApp otomatis menanyakan ketersediaan produk.",
    highlightLabel: "Pencatatan otomatis",
    highlightText: "Kode pesanan langsung tersimpan dan bisa dicek statusnya.",
  },
  {
    id: 2,
    tabLabel: "03 Bayar",
    stepTag: "Tahap 03",
    title: "Bayar QRIS atau COD Dekat",
    desc: "Area Purwokerto & sekitarnya bisa bayar COD atau scan QRIS TOKO ANDREAS. Pesanan luar kota dibayar dulu sebelum dibelikan lewat Shopee.",
    highlightLabel: "Metode pembayaran resmi",
    highlightText: "QRIS TOKO ANDREAS (NMID terdaftar) atau bayar di tempat.",
  },
  {
    id: 3,
    tabLabel: "04 Packing",
    stepTag: "Tahap 04",
    title: "Ambil Barang Segar & Packing SOP",
    desc: "Tim mengambil produk langsung dari Cimoring setelah pembayaran terverifikasi, lalu mengemas sesuai SOP 4 lapis.",
    highlightLabel: "Standar kemasan aman",
    highlightText: "Sealer, apit kardus, kardus melingkar, bubble wrap (Rp2.000).",
  },
  {
    id: 4,
    tabLabel: "05 Kirim",
    stepTag: "Tahap 05",
    title: "Antar COD atau Kirim via Shopee",
    desc: "Pesanan dekat diantar COD langsung, sedangkan luar kota atau luar provinsi kami belikan dan kirimkan lewat Shopee dengan resi yang bisa dipantau.",
    highlightLabel: "Pantau pengiriman",
    highlightText: "Status dan nomor resi diperbarui admin di halaman Cek Pesanan.",
  },
];

// Pola QRIS dekoratif 15x15 deterministik agar aman SSR & hydration.
const QR_CELLS = (() => {
  const n = 15;
  let seed = 11;
  function rnd() {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  }
  function finder(x, y) {
    const origins = [
      [0, 0],
      [8, 0],
      [0, 8],
    ];
    for (let k = 0; k < origins.length; k++) {
      const lx = x - origins[k][0];
      const ly = y - origins[k][1];
      if (lx >= -1 && lx <= 7 && ly >= -1 && ly <= 7) {
        if (lx < 0 || ly < 0 || lx > 6 || ly > 6) return 0;
        return lx === 0 ||
          lx === 6 ||
          ly === 0 ||
          ly === 6 ||
          (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4)
          ? 1
          : 0;
      }
    }
    return null;
  }

  const cells = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const f = finder(x, y);
      cells.push(f === null ? rnd() > 0.52 : Boolean(f));
    }
  }
  return cells;
})();

function CheckMarkIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
      <path
        d="M3.5 8.5l3 3 6-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StageMock({ beatId, reduceMotion }) {
  const reveal = (delay) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { ...TRANSITION.reveal, delay },
        };

  if (beatId === 0) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <motion.div {...reveal(0.04)}>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
              Rasa Pilihan
            </p>
            <div className="mt-2.5 flex items-center gap-3">
              {[
                { color: "#C83E2B", active: false },
                { color: "#E0A030", active: false },
                { color: "#1F4E3D", active: true },
                { color: "#6E3B2B", active: false },
              ].map((sw) => (
                <span
                  key={sw.color}
                  className="relative block h-8 w-8 rounded-full border border-black/10"
                  style={{ backgroundColor: sw.color }}
                >
                  {sw.active && (
                    <motion.span
                      initial={reduceMotion ? false : { scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ ...SPRING.pop, delay: 0.14 }}
                      className="absolute -inset-1 rounded-full border-2 border-ink"
                    />
                  )}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div {...reveal(0.1)}>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
              Pengantaran
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <span className="rounded-full border border-subtle bg-canvas px-3 py-1.5 text-xs font-semibold text-ink">
                COD Dekat
              </span>
              <motion.span
                initial={reduceMotion ? false : { scale: 0.94, opacity: 0.6 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ ...SPRING.pop, delay: 0.2 }}
                className="rounded-full border border-chili bg-chili px-3 py-1.5 text-xs font-semibold text-white"
              >
                Luar Kota (Shopee)
              </motion.span>
            </div>
          </motion.div>
        </div>

        <motion.div {...reveal(0.14)}>
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
            Ukuran Kemasan
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {["200 g", "250 g", "500 g", "Bal 2 kg"].map((size) => {
              const selected = size === "500 g";
              return (
                <span
                  key={size}
                  className={`relative overflow-hidden rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    selected
                      ? "border-chili bg-chili text-white"
                      : "border-subtle bg-canvas text-ink"
                  }`}
                >
                  {size}
                </span>
              );
            })}
          </div>
        </motion.div>

        <motion.div {...reveal(0.2)}>
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
            Nama &amp; Nomor WA
          </p>
          <div className="mt-2 space-y-2.5 rounded-xl border border-subtle bg-canvas p-3.5">
            <div className="h-2.5 overflow-hidden rounded-full bg-[var(--track-neutral)]">
              <motion.div
                className="h-full w-[86%] origin-left rounded-full bg-chili"
                initial={reduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.42, delay: 0.26, ease: [0.23, 1, 0.32, 1] }}
              />
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-[var(--track-neutral)]">
              <motion.div
                className="h-full w-[58%] origin-left rounded-full bg-chili"
                initial={reduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.38, delay: 0.36, ease: [0.23, 1, 0.32, 1] }}
              />
            </div>
          </div>
        </motion.div>

        <motion.div
          {...reveal(0.26)}
          className="rounded-full bg-ink px-5 py-3 text-center text-xs font-bold text-canvas sm:text-sm"
        >
          Konfirmasi &amp; Lanjut ke WhatsApp
        </motion.div>
      </div>
    );
  }

  if (beatId === 1) {
    return (
      <div className="space-y-4">
        <motion.div
          {...reveal(0.04)}
          className="flex items-center justify-between gap-3 border-b border-subtle pb-3.5"
        >
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-chili text-sm font-bold text-white">
              A
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Admin CimoFood</p>
              <p className="text-xs text-muted">
                Konfirmasi stok, titik COD, &amp; ongkir Shopee
              </p>
            </div>
          </div>
          <span className="rounded-full border border-subtle bg-sand px-2.5 py-1 text-[11px] font-semibold text-ink">
            Status: Pending
          </span>
        </motion.div>

        <div className="flex flex-col gap-3">
          <motion.div
            {...reveal(0.12)}
            className="max-w-[88%] self-end rounded-2xl rounded-br-sm bg-[var(--tint-chili-soft)] px-4 py-3 text-xs font-medium text-ink sm:text-sm"
          >
            Halo Admin CimoFood, apakah produk ini masih ada?
          </motion.div>

          <motion.div
            {...reveal(0.22)}
            className="max-w-[88%] self-start rounded-2xl rounded-bl-sm bg-sand px-4 py-3 text-xs font-medium text-ink sm:text-sm"
          >
            <span className="inline-flex items-center gap-2">
              <motion.span
                initial={reduceMotion ? false : { scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ ...SPRING.pop, delay: 0.3 }}
                className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest text-white"
              >
                <CheckMarkIcon className="h-3 w-3" />
              </motion.span>
              <span>Stok aman, sudah dicek langsung ke rumah produksi.</span>
            </span>
          </motion.div>

          <motion.div
            {...reveal(0.32)}
            className="max-w-[88%] self-start space-y-2.5 rounded-2xl rounded-bl-sm bg-sand px-4 py-3.5 text-xs sm:text-sm"
          >
            <p className="font-semibold text-ink">
              Rincian total &amp; pengiriman
            </p>
            <div className="h-2 w-56 max-w-full overflow-hidden rounded-full bg-[var(--track-neutral)]">
              <motion.div
                className="h-full w-full origin-left rounded-full bg-control"
                initial={reduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.38, delay: 0.38, ease: [0.23, 1, 0.32, 1] }}
              />
            </div>
            <div className="h-2 w-36 max-w-full overflow-hidden rounded-full bg-[var(--track-neutral)]">
              <motion.div
                className="h-full w-full origin-left rounded-full bg-control"
                initial={reduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.34, delay: 0.44, ease: [0.23, 1, 0.32, 1] }}
              />
            </div>
            <span className="inline-flex rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-3 py-1 text-xs font-bold text-[var(--tint-forest-ink)]">
              Siap COD atau kirim Shopee
            </span>
          </motion.div>
        </div>
      </div>
    );
  }

  if (beatId === 2) {
    return (
      <div className="space-y-5">
        <motion.div
          {...reveal(0.04)}
          className="flex flex-col gap-4 rounded-xl border border-subtle bg-canvas p-4 sm:flex-row sm:items-center sm:p-5"
        >
          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-subtle bg-white p-2.5 sm:h-32 sm:w-32">
            <div className="grid h-full w-full grid-cols-[repeat(15,minmax(0,1fr))]">
              {QR_CELLS.map((on, i) => (
                <span
                  key={i}
                  className={on ? "block bg-[#171614]" : "block bg-transparent"}
                />
              ))}
            </div>
            {!reduceMotion && (
              <motion.span
                aria-hidden="true"
                initial={{ y: 6, opacity: 0 }}
                animate={{ y: [6, 98, 52], opacity: [0, 1, 1, 0] }}
                transition={{ duration: 1.15, delay: 0.12, ease: [0.23, 1, 0.32, 1] }}
                className="pointer-events-none absolute inset-x-2 top-0 h-0.5 rounded-full bg-chili"
              />
            )}
          </div>

          <div className="space-y-2">
            <span className="inline-flex rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--tint-forest-ink)]">
              QRIS Statis Resmi
            </span>
            <p className="font-display text-lg font-bold text-ink sm:text-xl">
              QRIS TOKO ANDREAS
            </p>
            <p className="text-xs leading-relaxed text-muted sm:text-sm">
              Scan setelah admin konfirmasi stok di WA. Pembeli area Purwokerto
              juga bisa memilih bayar tunai saat COD.
            </p>
          </div>
        </motion.div>

        <motion.div
          {...reveal(0.14)}
          className="space-y-3 rounded-xl border border-dashed border-control bg-canvas p-4 sm:p-5"
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
            Konfirmasi WA atau Cek Pesanan
          </p>

          <div className="flex items-center gap-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-subtle bg-surface text-[var(--accent-chili-text)]">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="18" height="16" rx="3" />
                <circle cx="9" cy="10" r="1.8" />
                <path d="M4 18l5-5 4 4 3-3 4 4" />
              </svg>
            </span>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink">
                bukti-qris.jpg
              </p>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--track-neutral)]">
                <motion.div
                  className="h-full w-full origin-left rounded-full bg-chili"
                  initial={reduceMotion ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.55, delay: 0.22, ease: [0.23, 1, 0.32, 1] }}
                />
              </div>
            </div>

            <motion.span
              initial={reduceMotion ? false : { scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ ...SPRING.pop, delay: 0.62 }}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-forest text-white"
            >
              <CheckMarkIcon className="h-4 w-4" />
            </motion.span>
          </div>

          <motion.p
            {...reveal(0.45)}
            className="text-xs font-semibold text-forest sm:text-sm"
          >
            Pembayaran diterima, admin mulai proses pesanan
          </motion.p>
        </motion.div>
      </div>
    );
  }

  if (beatId === 3) {
    const layers = [
      ["1", "Lapis 1 · Sealer rapat", 0.14],
      ["2", "Lapis 2 · Kardus apit kanan kiri", 0.22],
      ["3", "Lapis 3 · Kardus melingkar", 0.3],
      ["4", "Lapis 4 · Bubble wrap & foto bukti", 0.38],
    ];

    return (
      <div className="space-y-5">
        <motion.div
          {...reveal(0.04)}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-3.5 py-1 text-xs font-bold text-[var(--tint-forest-ink)]"
        >
          <span className="grid h-4 w-4 place-items-center rounded-full bg-forest text-white">
            <CheckMarkIcon className="h-2.5 w-2.5" />
          </span>
          <span>Pembayaran terverifikasi</span>
        </motion.div>

        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <svg
            viewBox="0 0 200 200"
            className="h-40 w-40 shrink-0 sm:h-44 sm:w-44"
            aria-hidden="true"
          >
            <motion.rect
              x="4"
              y="4"
              width="192"
              height="192"
              rx="26"
              fill="var(--layer-l4-bg)"
              stroke="var(--layer-l4-stroke)"
              strokeWidth="2"
              initial={reduceMotion ? false : { opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...SPRING.pop, delay: 0.36 }}
              style={{ transformOrigin: "100px 100px" }}
            />
            <motion.rect
              x="28"
              y="28"
              width="144"
              height="144"
              rx="20"
              fill="var(--layer-l3-bg)"
              stroke="var(--layer-l3-stroke)"
              strokeWidth="2"
              initial={reduceMotion ? false : { opacity: 0, scale: 0.84 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...SPRING.pop, delay: 0.28 }}
              style={{ transformOrigin: "100px 100px" }}
            />
            <motion.rect
              x="52"
              y="52"
              width="96"
              height="96"
              rx="15"
              fill="var(--layer-l2-bg)"
              stroke="var(--layer-l2-stroke)"
              strokeWidth="2"
              initial={reduceMotion ? false : { opacity: 0, scale: 0.82 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...SPRING.pop, delay: 0.2 }}
              style={{ transformOrigin: "100px 100px" }}
            />
            <motion.rect
              x="72"
              y="72"
              width="56"
              height="56"
              rx="11"
              fill="var(--accent-chili)"
              initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...SPRING.pop, delay: 0.12 }}
              style={{ transformOrigin: "100px 100px" }}
            />
            <motion.text
              x="100"
              y="111"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Georgia, serif"
              fontWeight="700"
              fontSize="32"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25, delay: 0.14 }}
            >
              C
            </motion.text>
          </svg>

          <ul className="flex-1 space-y-3 text-xs font-semibold text-ink sm:text-sm">
            {layers.map(([no, text, delay]) => (
              <motion.li
                key={no}
                {...reveal(delay)}
                className="flex items-center gap-3"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[var(--accent-chili-text)] text-xs font-bold text-[var(--accent-chili-text)] tabular-nums">
                  {no}
                </span>
                <span>{text}</span>
              </motion.li>
            ))}
          </ul>
        </div>

        <motion.span
          {...reveal(0.44)}
          className="inline-flex rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-3.5 py-1 text-xs font-bold text-[var(--tint-forest-ink)]"
        >
          Siap kirim sesuai SOP 4 lapis
        </motion.span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <motion.div {...reveal(0.04)} className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-subtle bg-canvas p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
            Area Dekat
          </p>
          <p className="mt-1 text-sm font-bold text-ink">
            COD Purwokerto &amp; Sekitarnya
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Diantar langsung sesuai titik kesepakatan WA
          </p>
        </div>

        <div className="rounded-xl border border-chili bg-[var(--tint-chili-soft)] p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--accent-chili-text)]">
            Luar Kota / Provinsi
          </p>
          <p className="mt-1 text-sm font-bold text-ink">
            Diproses via Shopee
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Ekspedisi Shopee dengan nomor resi aktif
          </p>
        </div>
      </motion.div>

      <motion.div
        {...reveal(0.12)}
        className="space-y-2.5 rounded-xl border border-subtle bg-canvas p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
            Status &amp; Resi di Halaman Cek Pesanan
          </p>
          <span className="rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--tint-forest-ink)]">
            Diupdate admin
          </span>
        </div>
        <div className="rounded-lg border border-subtle bg-surface px-4 py-3 font-mono text-sm font-bold tracking-[0.22em] text-ink">
          <motion.span
            className="inline-block"
            initial={
              reduceMotion
                ? false
                : { clipPath: "inset(0 100% 0 0)" }
            }
            animate={{ clipPath: "inset(0 0% 0 0)" }}
            transition={{ duration: 0.48, delay: 0.2, ease: [0.23, 1, 0.32, 1] }}
          >
            ••••••••••••
          </motion.span>
        </div>
      </motion.div>

      <motion.div {...reveal(0.2)} className="pt-1">
        <div className="overflow-hidden pb-1.5">
          <motion.div
            className="flex justify-end"
            initial={reduceMotion ? false : { x: "-84%" }}
            animate={{ x: "0%" }}
            transition={{ duration: 0.85, delay: 0.25, ease: [0.23, 1, 0.32, 1] }}
          >
            <svg
              viewBox="0 0 36 22"
              className="h-7 w-12 text-ink"
              aria-hidden="true"
            >
              <rect
                x="0"
                y="1"
                width="23"
                height="14"
                rx="2.5"
                fill="currentColor"
              />
              <path d="M25 5h6l4 5v5H25z" fill="#C83E2B" />
              <circle
                cx="8"
                cy="17"
                r="3.4"
                fill="var(--bg-surface)"
                stroke="currentColor"
                strokeWidth="2"
              />
              <circle
                cx="29"
                cy="17"
                r="3.4"
                fill="var(--bg-surface)"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
          </motion.div>
        </div>

        <div className="h-2.5 overflow-hidden rounded-full bg-[var(--track-neutral)]">
          <motion.div
            className="h-full w-full origin-left rounded-full bg-chili"
            initial={reduceMotion ? false : { scaleX: 0.14 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.85, delay: 0.25, ease: [0.23, 1, 0.32, 1] }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-ink sm:text-sm">
          {[
            { label: "Dikemas", delay: 0.28 },
            { label: "Dalam perjalanan", delay: 0.56 },
            { label: "Tiba renyah", delay: 0.86 },
          ].map((node) => (
            <span key={node.label} className="inline-flex items-center gap-1.5">
              <motion.span
                initial={reduceMotion ? false : { scale: 0.6, opacity: 0.35 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ ...SPRING.pop, delay: node.delay }}
                className="h-2.5 w-2.5 rounded-full bg-chili"
                aria-hidden="true"
              />
              <span>{node.label}</span>
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

export function OrderFlowStage() {
  const tabRefs = useRef([]);
  const lastBeatRef = useRef(0);
  const reduceMotion = useSafeReducedMotion();

  const [activeBeat, setActiveBeat] = useState(0);
  const [direction, setDirection] = useState(1);

  const handleSelectBeat = useCallback((beatIdx, shouldFocus = false) => {
    const bounded = Math.max(0, Math.min(ORDER_BEATS.length - 1, beatIdx));
    if (shouldFocus) {
      tabRefs.current[bounded]?.focus();
    }

    if (bounded !== lastBeatRef.current) {
      setDirection(bounded > lastBeatRef.current ? 1 : -1);
      lastBeatRef.current = bounded;
      setActiveBeat(bounded);
    }
  }, []);

  function handleTabKeyDown(e, currentIdx) {
    const total = ORDER_BEATS.length;
    let nextIdx = null;
    if (e.key === "ArrowRight") nextIdx = (currentIdx + 1) % total;
    if (e.key === "ArrowLeft") nextIdx = (currentIdx - 1 + total) % total;
    if (e.key === "Home") nextIdx = 0;
    if (e.key === "End") nextIdx = total - 1;
    if (nextIdx === null) return;

    e.preventDefault();
    handleSelectBeat(nextIdx, true);
  }

  const currentBeat = ORDER_BEATS[activeBeat];
  const pressProps = getPressProps(reduceMotion);

  return (
    <section
      id="alur-pemesanan"
      aria-labelledby="alur-heading"
      className="bg-[var(--bg-forest-band)] py-12 text-[var(--ink-on-forest)] sm:py-14 lg:py-16"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <h2
              id="alur-heading"
              className="font-display text-3xl font-bold tracking-[-0.02em] text-[var(--ink-on-forest)] text-balance sm:text-4xl"
            >
              Alur Pemesanan Tanpa Risiko Stok Kosong
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-on-forest-muted)] sm:text-base">
              Pembeli cukup tanya stok lewat WhatsApp dulu sebelum bayar. Area
              dekat bisa COD, sementara luar kota diproses lewat Shopee.
            </p>
          </div>

          <div
            className="flex flex-wrap gap-1.5 md:shrink-0"
            role="tablist"
            aria-label="Pilih tahap alur pemesanan"
          >
            {ORDER_BEATS.map((b) => {
              const active = activeBeat === b.id;
              return (
                <motion.button
                  key={b.id}
                  ref={(el) => {
                    tabRefs.current[b.id] = el;
                  }}
                  id={`alur-tab-${b.id}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`alur-panel-${b.id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => handleSelectBeat(b.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, b.id)}
                  {...pressProps}
                  className={`relative min-h-11 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[var(--pill-on-forest-bg)] text-[var(--pill-on-forest-ink)]"
                      : "border-[var(--border-on-forest)] bg-[var(--surface-on-forest)] text-[var(--ink-on-forest)] hover:bg-[var(--surface-on-forest-hover)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="order-active-tab"
                      transition={SPRING.selection}
                      className="absolute inset-0 rounded-full bg-[var(--pill-on-forest-bg)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{b.tabLabel}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        <div
          className="mb-7 h-1 w-full overflow-hidden rounded-full bg-[var(--surface-on-forest)]"
          aria-hidden="true"
        >
          <motion.div
            className="h-full w-full origin-left bg-[var(--ink-on-forest-accent)]"
            animate={{ scaleX: (activeBeat + 1) / ORDER_BEATS.length }}
            transition={SPRING.selection}
          />
        </div>

        <div
          id={`alur-panel-${currentBeat.id}`}
          role="tabpanel"
          aria-labelledby={`alur-tab-${currentBeat.id}`}
          className="overflow-x-clip"
        >
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.article
              key={currentBeat.id}
              custom={direction}
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * 20, filter: BLUR.panel }
              }
              animate={
                reduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, x: 0, filter: "blur(0px)" }
              }
              exit={
                reduceMotion
                  ? { opacity: 0, transition: TRANSITION.panelOut }
                  : {
                      opacity: 0,
                      x: direction * -18,
                      filter: BLUR.panel,
                      transition: TRANSITION.panelOut,
                    }
              }
              transition={TRANSITION.panelIn}
              className="grid items-stretch gap-6 md:grid-cols-12 lg:gap-8"
            >
              <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[var(--border-on-forest)] bg-[var(--surface-on-forest)] p-6 sm:p-7 md:col-span-5">
                <div className="space-y-4">
                  <p className="text-xs font-bold text-[var(--ink-on-forest-accent)] tabular-nums">
                    {currentBeat.stepTag} dari 05
                  </p>
                  <h3 className="font-display text-2xl font-bold leading-tight tracking-[-0.015em] text-[var(--ink-on-forest)] text-balance sm:text-3xl">
                    {currentBeat.title}
                  </h3>
                  <motion.div
                    initial={reduceMotion ? false : { scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
                    className="h-[3px] w-16 origin-left rounded-full bg-[var(--ink-on-forest-accent)]"
                    aria-hidden="true"
                  />
                  <p className="text-sm leading-relaxed text-[var(--ink-on-forest-muted)] sm:text-base">
                    {currentBeat.desc}
                  </p>

                  <div className="rounded-xl border border-[var(--border-on-forest)] bg-[var(--bg-forest-band)] p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--ink-on-forest-accent)]">
                      {currentBeat.highlightLabel}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-on-forest)] sm:text-sm">
                      {currentBeat.highlightText}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-on-forest)] pt-4">
                  <div className="flex items-center gap-2">
                    <motion.button
                      type="button"
                      disabled={activeBeat === 0}
                      onClick={() => handleSelectBeat(activeBeat - 1)}
                      {...getPressProps(reduceMotion, activeBeat === 0)}
                      className="min-h-11 rounded-md border border-[var(--border-on-forest)] bg-[var(--bg-forest-band)] px-3.5 text-xs font-semibold text-[var(--ink-on-forest)] hover:bg-[var(--surface-on-forest-hover)] transition-colors disabled:border-dashed disabled:text-[var(--ink-on-forest-muted)]"
                    >
                      Sebelumnya
                    </motion.button>
                    <motion.button
                      type="button"
                      disabled={activeBeat === ORDER_BEATS.length - 1}
                      onClick={() => handleSelectBeat(activeBeat + 1)}
                      {...getPressProps(
                        reduceMotion,
                        activeBeat === ORDER_BEATS.length - 1
                      )}
                      className="min-h-11 rounded-md border border-[var(--pill-on-forest-bg)] bg-[var(--pill-on-forest-bg)] px-3.5 text-xs font-semibold text-[var(--pill-on-forest-ink)] hover:opacity-95 transition-opacity disabled:border-dashed disabled:border-[var(--border-on-forest)] disabled:bg-transparent disabled:text-[var(--ink-on-forest-muted)]"
                    >
                      Tahap Berikutnya
                    </motion.button>
                  </div>
                  <span className="text-xs font-semibold text-[var(--ink-on-forest-muted)] tabular-nums">
                    0{activeBeat + 1} / 05
                  </span>
                </div>
              </div>

              <div className="flex md:col-span-7">
                <div className="flex w-full min-h-[340px] flex-col justify-center rounded-2xl border border-[var(--border-on-forest)] bg-surface p-6 text-ink shadow-[0_16px_38px_rgba(0,0,0,0.18)] sm:min-h-[370px] sm:p-8">
                  <StageMock
                    beatId={currentBeat.id}
                    reduceMotion={reduceMotion}
                  />
                </div>
              </div>
            </motion.article>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
