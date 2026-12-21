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
import { formatRupiah, normalizeWhatsapp } from "@/lib/pricing";
import {
  BLUR,
  SPRING,
  TRANSITION,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import { FactTicker, SectionReveal } from "./motion/MotionPrimitives";
import { SectionBackdrop } from "./motion/SectionBackdrop";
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
  const closingRef = useRef(null);
  const reduceMotion = useSafeReducedMotion();

  const hampersProduct = products.find((p) => p.category === "hampers");
  const hampersVariants = hampersProduct?.variants || [];
  const hampersVariant =
    hampersVariants.find((v) => v.is_available) || hampersVariants[0] || null;

  const pirtNumber =
    settings?.pirt_number && !settings.pirt_number.startsWith("[")
      ? settings.pirt_number
      : "Terdaftar Dinas Kesehatan";
  const halalNumber =
    settings?.halal_number && !settings.halal_number.startsWith("[")
      ? settings.halal_number
      : "Tersertifikasi Halal";
  const heroFacts = [
    {
      label: "Sertifikat",
      value: halalNumber === "Tersertifikasi Halal" ? "Halal" : halalNumber,
    },
    {
      label: "Izin edar",
      value:
        pirtNumber === "Terdaftar Dinas Kesehatan" ? "PIRT Dinkes" : pirtNumber,
    },
    { label: "Harga", value: "Tidak melebihi Shopee" },
  ];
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
          className="relative overflow-hidden bg-canvas"
        >
          <SectionBackdrop targetRef={heroRef} variant="hero" />
          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:py-14">
            <div className="grid items-center gap-8 md:grid-cols-12 lg:gap-14">
              <div className="md:col-span-6 lg:col-span-7">
                <h1
                  id="hero-heading"
                  className="max-w-xl font-display text-3xl font-bold leading-[1.08] tracking-[-0.02em] text-ink text-balance sm:text-4xl lg:text-[3.4rem]"
                >
                  Cimoring Asli Sejak 2017, Dikemas Aman ke Kota Kamu.
                </h1>

                <motion.p
                  {...heroItemMotion(0.06)}
                  className="mt-5 max-w-md text-base leading-relaxed text-muted sm:text-lg"
                >
                  Pesan langsung dari rumah produksi, cek stok lewat WhatsApp,
                  lalu pilih COD Purwokerto atau kirim luar kota via Shopee.
                </motion.p>

                <motion.div
                  {...heroItemMotion(0.12)}
                  className="mt-7 flex flex-wrap items-center gap-3"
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

                <motion.p
                  {...heroItemMotion(0.16)}
                  className="mt-4 max-w-md text-sm leading-relaxed text-muted"
                >
                  Stok selalu dicek dulu lewat WhatsApp sebelum kamu bayar lewat
                  QRIS atau COD.
                </motion.p>

                <motion.dl
                  {...heroItemMotion(0.2)}
                  className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-subtle pt-5"
                >
                  {heroFacts.map((fact, idx) => (
                    <div
                      key={fact.label}
                      className={idx === 0 ? "" : "border-l border-subtle pl-4"}
                    >
                      <dt className="text-xs text-muted">{fact.label}</dt>
                      <dd className="mt-1 text-sm font-semibold leading-snug text-ink">
                        {fact.value}
                      </dd>
                    </div>
                  ))}
                </motion.dl>
              </div>

              <div className="md:col-span-6 lg:col-span-5">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-sand md:aspect-[5/6] lg:aspect-[4/5]">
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
                    className="h-full w-full object-cover object-[68%_50%]"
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
          ref={closingRef}
          aria-label="Reseller dan paket hampers Cimoring"
          className="relative overflow-hidden bg-canvas py-12 sm:py-14 lg:py-16"
        >
          <SectionBackdrop targetRef={closingRef} variant="closing" />
          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid items-stretch gap-8 md:grid-cols-12 lg:gap-12">
              <SectionReveal className="flex flex-col justify-between md:col-span-7">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-forest">
                    Kemitraan &amp; Grosir
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-bold leading-tight tracking-[-0.02em] text-ink text-balance sm:text-4xl">
                    Ingin Jual Ulang Cimoring di Sekitarmu?
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
                    UMKM Cimoring melayani reseller dan dropshipper langsung dari
                    rumah produksi dengan pendampingan pengemasan dari tim
                    CimoFood.
                  </p>

                  <ol className="mt-6 divide-y divide-subtle border-y border-subtle">
                    {RESELLER_POINTS.map((point, idx) => (
                      <li
                        key={point.title}
                        className="flex items-baseline gap-4 py-4"
                      >
                        <span className="w-6 shrink-0 text-xs font-semibold text-forest tabular-nums">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-ink sm:text-base">
                            {point.title}
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-muted">
                            {point.detail}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {adminWa ? (
                    <motion.a
                      href={`https://wa.me/${adminWa}?text=${encodeURIComponent(
                        "Halo Admin CimoFood, saya tertarik menanyakan daftar harga reseller Cimoring."
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      {...pressProps}
                      className="min-h-11 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-canvas hover:opacity-90 transition-opacity"
                    >
                      <span>Tanya Daftar Harga Reseller via WA</span>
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
                    </motion.a>
                  ) : (
                    <MotionLink
                      href="/katalog"
                      {...pressProps}
                      className="min-h-11 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-canvas hover:opacity-90 transition-opacity"
                    >
                      <span>Lihat Katalog &amp; Ukuran Bal 2 kg</span>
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
                  )}
                </div>
              </SectionReveal>

              <SectionReveal
                delay={0.08}
                className="group flex flex-col overflow-hidden rounded-2xl border border-subtle bg-sand md:col-span-5"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-surface">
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

                <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.06em] text-amber-ink">
                      Oleh-Oleh &amp; Hantaran
                    </p>
                    <h2 className="mt-1.5 font-display text-2xl font-bold leading-snug text-ink">
                      {hampersProduct?.name || "Paket Hampers & Oleh-Oleh"}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {hampersProduct?.description ||
                        "Bundling pilihan varian rasa dengan kemasan rapi untuk hadiah, tamu kampus, atau hantaran musim liburan."}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-subtle pt-4">
                    {hampersVariant && (
                      <div className="mb-4 flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-muted">
                          {hampersVariant.size_label}
                        </span>
                        <span className="text-lg font-bold text-ink tabular-nums">
                          {formatRupiah(hampersVariant.sell_price)}
                        </span>
                      </div>
                    )}
                    <MotionLink
                      href="/katalog?kategori=hampers"
                      {...pressProps}
                      className="min-h-11 inline-flex w-full items-center justify-center rounded-full bg-chili px-6 py-2.5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors sm:w-auto"
                    >
                      Pesan Paket Hampers
                    </MotionLink>
                  </div>
                </div>
              </SectionReveal>
            </div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
