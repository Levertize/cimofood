"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  MotionConfig,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { normalizeWhatsapp } from "@/lib/pricing";
import {
  BLUR,
  SPRING,
  TRANSITION,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import { FactTicker, SectionReveal } from "./motion/MotionPrimitives";
import { VarianShowcase } from "./VarianShowcase";
import { PackingShowcase } from "./PackingShowcase";
import { OrderFlowStage } from "./OrderFlowStage";

const MARQUEE_FACTS = [
  "Produksi Mandiri Sejak 2017",
  "Bersertifikat Halal & Izin PIRT",
  "Konfirmasi Stok & Bayar via WhatsApp",
  "Pembayaran QRIS TOKO ANDREAS",
  "Kemasan Aman 4 Lapis (Rp2.000/Order)",
  "COD Purwokerto & Luar Kota via Shopee",
];

const RESELLER_POINTS = [
  {
    title: "Tanpa minimal order",
    detail:
      "Cocok untuk reseller maupun dropshipper yang baru mulai menawarkan Cimoring di sekitar kampus atau kantor.",
  },
  {
    title: "Harga grosir khusus",
    detail:
      "Tersedia skema harga reseller serta pilihan kemasan besar bal 2 kg untuk stok jual kembali.",
  },
  {
    title: "Dibantu pengemasan aman",
    detail:
      "Pengiriman jarak jauh tetap dikemas sesuai SOP 4 lapis oleh tim CimoFood agar keripik tiba utuh.",
  },
];

const MotionLink = motion.create(Link);

export function LandingExperience({ products, settings }) {
  const heroRef = useRef(null);
  const reduceMotion = useSafeReducedMotion();

  const hampersProduct = products.find((p) => p.category === "hampers");

  const pirtNumber =
    settings?.pirt_number && !settings.pirt_number.startsWith("[")
      ? settings.pirt_number
      : "Terdaftar Dinas Kesehatan";
  const halalNumber =
    settings?.halal_number && !settings.halal_number.startsWith("[")
      ? settings.halal_number
      : "Tersertifikasi Halal";
  const adminWa = normalizeWhatsapp(settings?.admin_whatsapp);

  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const smoothHeroProgress = useSpring(heroScrollProgress, SPRING.scroll);
  const heroPhotoY = useTransform(smoothHeroProgress, [0, 1], [0, -22]);
  const heroPhotoScale = useTransform(smoothHeroProgress, [0, 1], [1, 1.05]);

  const pressProps = getPressProps(reduceMotion);

  const heroItemMotion = (delay) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12, filter: BLUR.icon },
          animate: { opacity: 1, y: 0, filter: "blur(0px)" },
          transition: { ...TRANSITION.reveal, delay },
        };

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip">
        <section
          ref={heroRef}
          aria-labelledby="hero-heading"
          className="bg-canvas"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
            <div className="grid items-center gap-8 md:grid-cols-12 lg:gap-10">
              <div className="space-y-5 md:col-span-6">
                <h1
                  id="hero-heading"
                  className="font-display text-3xl font-bold leading-[1.12] tracking-[-0.02em] text-ink text-balance sm:text-4xl lg:text-5xl"
                >
                  Cimoring Asli Sejak 2017, Dikemas Aman ke Kota Kamu.
                </h1>

                <motion.p
                  {...heroItemMotion(0.06)}
                  className="max-w-lg text-base leading-relaxed text-muted sm:text-lg"
                >
                  Pesan langsung dari rumah produksi UMKM Cimoring, tanya stok
                  lewat WhatsApp, lalu pilih COD area Purwokerto atau pengiriman
                  luar kota via Shopee.
                </motion.p>

                <motion.div
                  {...heroItemMotion(0.12)}
                  className="flex flex-wrap items-center gap-3 pt-1"
                >
                  <MotionLink
                    href="/katalog"
                    {...pressProps}
                    className="min-h-11 inline-flex items-center gap-2 rounded-full bg-chili px-6 py-3 text-sm font-semibold text-white hover:bg-chili-hover transition-colors"
                  >
                    <span>Pilih Varian Cimoring</span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      aria-hidden="true"
                    >
                      <path d="M5 12h14M13 5l7 7-7 7" />
                    </svg>
                  </MotionLink>
                  <MotionLink
                    href="/cek-pesanan"
                    {...pressProps}
                    className="min-h-11 inline-flex items-center rounded-full border border-control bg-surface px-5 py-3 text-sm font-semibold text-ink hover:bg-sand transition-colors"
                  >
                    Cek Status &amp; Resi
                  </MotionLink>
                </motion.div>

                <div className="grid gap-3 pt-2 sm:grid-cols-2">
                  <motion.div
                    {...heroItemMotion(0.18)}
                    className="rounded-xl border border-subtle bg-surface p-3.5"
                  >
                    <p className="text-xs font-semibold text-forest">
                      Sertifikat Halal
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-ink">
                      {halalNumber}
                    </p>
                  </motion.div>
                  <motion.div
                    {...heroItemMotion(0.24)}
                    className="rounded-xl border border-subtle bg-surface p-3.5"
                  >
                    <p className="text-xs font-semibold text-forest">
                      Izin Edar PIRT
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-ink">
                      {pirtNumber}
                    </p>
                  </motion.div>
                  <motion.div
                    {...heroItemMotion(0.3)}
                    className="sm:col-span-2 rounded-xl border border-subtle bg-sand p-3.5"
                  >
                    <p className="text-xs font-semibold text-amber-ink">
                      Jaminan Harga &amp; Stok Segar
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink">
                      Harga website dijaga tidak melebihi harga Shopee Cimoring.
                      Stok dan pengiriman dipastikan dulu di WhatsApp sebelum
                      kamu bayar lewat QRIS atau COD.
                    </p>
                  </motion.div>
                </div>
              </div>

              <div className="md:col-span-6">
                <div className="relative overflow-hidden rounded-2xl border border-subtle bg-sand aspect-[4/3]">
                  <motion.img
                    src="/images/hero-cimoring.jpg"
                    alt="Foto studio keripik Cimoring dalam kemasan standing pouch"
                    width="800"
                    height="600"
                    fetchPriority="high"
                    style={
                      reduceMotion
                        ? undefined
                        : { y: heroPhotoY, scale: heroPhotoScale }
                    }
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <FactTicker items={MARQUEE_FACTS} />

        <VarianShowcase
          products={products}
          packingFee={Number(settings?.packing_fee ?? 2000)}
        />

        <PackingShowcase />

        <OrderFlowStage />

        <section
          aria-label="Reseller dan paket hampers Cimoring"
          className="bg-canvas py-12 sm:py-14 lg:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-6 md:grid-cols-12">
              <SectionReveal className="flex flex-col justify-between rounded-2xl bg-[var(--bg-forest-band)] p-6 text-[var(--ink-on-forest)] sm:p-8 md:col-span-7">
                <div className="space-y-4">
                  <div className="space-y-2.5">
                    <h2 className="font-display text-2xl font-bold text-[var(--ink-on-forest)] sm:text-3xl">
                      Ingin Jual Ulang Cimoring di Sekitarmu?
                    </h2>
                    <p className="max-w-lg text-sm leading-relaxed text-[var(--ink-on-forest-muted)] sm:text-base">
                      UMKM Cimoring melayani reseller dan dropshipper langsung dari
                      rumah produksi dengan pendampingan pengemasan dari tim
                      CimoFood.
                    </p>
                  </div>

                  <ul className="grid gap-3 pt-1">
                    {RESELLER_POINTS.map((point, idx) => (
                      <li
                        key={point.title}
                        className="flex items-start gap-3 rounded-xl border border-[var(--border-on-forest)] bg-[var(--surface-on-forest)] p-3.5"
                      >
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--ink-on-forest-accent)] text-xs font-bold text-[var(--pill-on-forest-ink)] tabular-nums">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-[var(--ink-on-forest)]">
                            {point.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-on-forest-muted)] sm:text-sm">
                            {point.detail}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  {adminWa ? (
                    <motion.a
                      href={`https://wa.me/${adminWa}?text=${encodeURIComponent(
                        "Halo Admin CimoFood, saya tertarik menanyakan daftar harga reseller Cimoring."
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      {...pressProps}
                      className="min-h-11 inline-flex items-center rounded-full bg-[var(--pill-on-forest-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--pill-on-forest-ink)] hover:opacity-95 transition-opacity"
                    >
                      Tanya Daftar Harga Reseller via WA
                    </motion.a>
                  ) : (
                    <MotionLink
                      href="/katalog"
                      {...pressProps}
                      className="min-h-11 inline-flex items-center rounded-full bg-[var(--pill-on-forest-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--pill-on-forest-ink)] hover:opacity-95 transition-opacity"
                    >
                      Lihat Katalog &amp; Ukuran Bal 2 kg
                    </MotionLink>
                  )}
                </div>
              </SectionReveal>

              <SectionReveal
                delay={0.08}
                className="group flex flex-col justify-between rounded-2xl border border-subtle bg-sand p-6 sm:p-8 md:col-span-5"
              >
                <div className="space-y-4">
                  <div className="overflow-hidden rounded-xl border border-subtle bg-surface aspect-[4/3]">
                    <img
                      src={
                        hampersProduct?.image_url ||
                        "/images/cimoring-hampers.jpg"
                      }
                      alt="Paket hampers bundling Cimoring untuk hadiah dan oleh-oleh"
                      width="600"
                      height="450"
                      className="h-full w-full object-cover transition-transform duration-300 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]"
                    />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-ink">
                    {hampersProduct?.name || "Paket Hampers & Oleh-Oleh"}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted">
                    {hampersProduct?.description ||
                      "Bundling pilihan varian rasa dengan kemasan rapi untuk hadiah, tamu kampus, atau hantaran musim liburan."}
                  </p>
                </div>
                <div className="mt-6">
                  <MotionLink
                    href="/katalog?kategori=hampers"
                    {...pressProps}
                    className="min-h-11 inline-flex items-center rounded-full bg-chili px-5 py-2.5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors"
                  >
                    Pesan Paket Hampers
                  </MotionLink>
                </div>
              </SectionReveal>
            </div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
