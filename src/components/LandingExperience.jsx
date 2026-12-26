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
import { formatRupiah } from "@/lib/pricing";
import {
  SPRING,
  EASE,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import { VarianShowcase } from "./VarianShowcase";
import { PackingShowcase } from "./PackingShowcase";
import { OrderFlowStage } from "./OrderFlowStage";

const RESELLER_POINTS = [
  {
    title: "Tanpa Minimal Order",
    detail:
      "Mulai jualan dari jumlah kecil sesuai kebutuhan pasar di sekitar kampus atau kantor.",
  },
  {
    title: "Harga Grosir & Bal 2 kg",
    detail:
      "Tersedia skema harga reseller serta kemasan bal 2 kg dengan margin usaha lebih lega.",
  },
  {
    title: "Pengemasan SOP 4 Lapis",
    detail:
      "Paket dropship dikirim aman dengan foto bukti sebelum kirim agar keripik tiba utuh.",
  },
];

const MotionLink = motion.create(Link);

export function LandingExperience({ products, settings }) {
  const heroRef = useRef(null);
  const reduceMotion = useSafeReducedMotion();

  const hampersProduct = products.find((p) => p.category === "hampers");
  const hampersVariants = hampersProduct?.variants || [];
  const hampersVariant =
    hampersVariants.find((v) => Number(v.stock_qty ?? (v.is_available ? 20 : 0)) > 0) ||
    hampersVariants[0] ||
    null;
  const hampersStock = hampersVariant
    ? Math.max(
        0,
        Math.round(
          Number(
            hampersVariant.stock_qty ?? (hampersVariant.is_available ? 20 : 0)
          )
        )
      )
    : 0;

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

  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const smoothHeroProgress = useSpring(heroScrollProgress, SPRING.scroll);
  const heroPhotoY = useTransform(smoothHeroProgress, [0, 1], [0, -22]);
  const heroPhotoScale = useTransform(smoothHeroProgress, [0, 1], [1, 1.05]);

  const pressProps = getPressProps(reduceMotion);

  const heroEnter = (delay) =>
    reduceMotion
      ? {}
      : {
          initial: { y: 6 },
          animate: { y: 0 },
          transition: { duration: 0.24, ease: EASE.out, delay },
        };

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip">
        <section
          ref={heroRef}
          aria-labelledby="hero-heading"
          className="relative overflow-hidden bg-canvas"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:py-14">
            <div className="grid items-center gap-6 md:grid-cols-12 lg:gap-12">
              <div className="md:col-span-6 lg:col-span-7">
                <h1
                  id="hero-heading"
                  className="max-w-xl font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.02em] text-ink text-balance sm:text-4xl lg:text-[3.35rem]"
                >
                  Cimoring Asli Sejak 2017,{" "}
                  <em className="font-semibold italic text-[var(--accent-chili-text)]">
                    Dikemas Aman
                  </em>{" "}
                  ke Kota Kamu.
                </h1>

                <motion.p
                  {...heroEnter(0.04)}
                  className="mt-4 max-w-lg text-sm leading-relaxed text-muted sm:mt-5 sm:text-base lg:text-lg"
                >
                  Keripik aci renyah langsung dari rumah produksi Purwokerto.
                  Lihat sisa stok real-time, lalu pilih COD area dekat atau
                  kirim luar kota via Shopee.
                </motion.p>

                <motion.div
                  {...heroEnter(0.08)}
                  className="mt-5 flex flex-wrap items-center gap-3 sm:mt-6"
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
                    className="min-h-11 inline-flex items-center rounded-full border border-subtle bg-surface px-5 py-3 text-sm font-semibold text-ink hover:border-control hover:bg-sand transition-colors"
                  >
                    Cek Status &amp; Resi
                  </MotionLink>
                </motion.div>

                <motion.dl
                  {...heroEnter(0.12)}
                  className="mt-6 grid max-w-lg grid-cols-3 gap-3 border-t border-subtle pt-4 sm:mt-7 sm:gap-5 sm:pt-5"
                >
                  {heroFacts.map((fact, idx) => (
                    <div
                      key={fact.label}
                      className={
                        idx === 0 ? "" : "border-l border-subtle pl-3 sm:pl-5"
                      }
                    >
                      <dt className="text-xs text-muted">{fact.label}</dt>
                      <dd
                        className={`mt-1 text-xs font-semibold leading-snug sm:text-sm ${
                          idx === 0 ? "text-forest" : "text-ink"
                        }`}
                      >
                        {fact.value}
                      </dd>
                    </div>
                  ))}
                </motion.dl>
              </div>

              <div className="md:col-span-6 lg:col-span-5">
                <figure className="product-photo-frame relative aspect-[16/11] overflow-hidden rounded-2xl border border-subtle bg-sand sm:aspect-[4/3] md:aspect-[5/6] lg:aspect-[4/5]">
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
                  <figcaption className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-subtle bg-surface/90 px-3.5 py-1.5 text-xs font-semibold text-ink backdrop-blur-[2px]">
                    Produksi Mandiri · Purwokerto
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        <VarianShowcase products={products} />

        <PackingShowcase />

        <OrderFlowStage />

        <section
          aria-label="Reseller dan paket hampers Cimoring"
          className="relative overflow-hidden bg-canvas py-12 sm:py-14 lg:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid items-stretch gap-8 md:grid-cols-12 lg:gap-12">
              <motion.div
                initial={reduceMotion ? false : { y: 10 }}
                whileInView={reduceMotion ? undefined : { y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.28, ease: EASE.out }}
                className="flex flex-col justify-between md:col-span-7"
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-forest">
                    Kemitraan &amp; Grosir
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-bold leading-tight tracking-[-0.02em] text-ink text-balance sm:text-4xl">
                    Ingin Jual Ulang Cimoring di Sekitarmu?
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
                    Cocok untuk mahasiswa, pemilik warung, maupun reseller
                    camilan yang ingin mengambil langsung dari produksi
                    Purwokerto.
                  </p>

                  <div className="mt-7 grid gap-5 sm:grid-cols-3">
                    {RESELLER_POINTS.map((point) => (
                      <div
                        key={point.title}
                        className="border-t border-subtle pt-4"
                      >
                        <h3 className="font-display text-base font-bold leading-snug text-ink">
                          {point.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted">
                          {point.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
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
                </div>
              </motion.div>

              <motion.article
                initial={reduceMotion ? false : { y: 10 }}
                whileInView={reduceMotion ? undefined : { y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.28, ease: EASE.out, delay: 0.04 }}
                className="group flex flex-col overflow-hidden rounded-2xl border border-subtle bg-sand md:col-span-5"
              >
                <div className="product-photo-frame aspect-[4/3] w-full overflow-hidden bg-surface">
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
                      {hampersProduct?.name || "Paket Hampers Cimoring"}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {hampersProduct?.description ||
                        "Kemasan hampers rapi berisi pilihan rasa favorit khas Purwokerto untuk bingkisan keluarga atau rekan kerja."}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-subtle pt-4">
                    {hampersVariant && (
                      <div className="mb-4 flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-muted tabular-nums">
                          {hampersVariant.size_label} ·{" "}
                          <span
                            className={
                              hampersStock > 0
                                ? "font-semibold text-forest"
                                : "font-semibold text-chili-hover"
                            }
                          >
                            {hampersStock > 0
                              ? `Sisa ${hampersStock}`
                              : "Stok habis"}
                          </span>
                        </span>
                        <span className="font-display text-xl font-bold text-ink tabular-nums">
                          {formatRupiah(hampersVariant.sell_price)}
                        </span>
                      </div>
                    )}
                    <MotionLink
                      href="/katalog?kategori=hampers"
                      {...pressProps}
                      className="min-h-11 inline-flex w-full items-center justify-center rounded-full bg-chili px-6 py-2.5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors"
                    >
                      Pesan Paket Hampers
                    </MotionLink>
                  </div>
                </div>
              </motion.article>
            </div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
