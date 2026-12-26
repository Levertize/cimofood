"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { formatRupiah } from "@/lib/pricing";
import {
  EASE,
  TRANSITION,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import { useAuth } from "./AuthProvider";
import { useCart } from "./CartProvider";
import { flavorLabel, getFlavorPalette } from "./FlavorArt";

const MotionLink = motion.create(Link);

function getVariantStock(v) {
  if (!v) return 0;
  if (v.stock_qty !== undefined && v.stock_qty !== null) {
    return Math.max(0, Math.round(Number(v.stock_qty)));
  }
  return v.is_available ? 20 : 0;
}

function getCheapestAvailableVariant(variants = []) {
  const available = variants.filter((v) => getVariantStock(v) > 0);
  if (available.length > 0) {
    return available.reduce(
      (min, v) => (Number(v.sell_price) < Number(min.sell_price) ? v : min),
      available[0]
    );
  }
  return variants[0] || null;
}

function getCardSpanClasses(idx, total) {
  if (total === 1) {
    return {
      colSpan: "md:col-span-2 lg:col-span-6",
      isWideTablet: true,
      isWideDesktop: true,
    };
  }

  if (total === 2 || total === 4) {
    return {
      colSpan: "md:col-span-1 lg:col-span-3",
      isWideTablet: false,
      isWideDesktop: false,
    };
  }

  if (total === 5) {
    if (idx < 3) {
      return {
        colSpan: "md:col-span-1 lg:col-span-2",
        isWideTablet: false,
        isWideDesktop: false,
      };
    }
    if (idx === 3) {
      return {
        colSpan: "md:col-span-1 lg:col-span-3",
        isWideTablet: false,
        isWideDesktop: true,
      };
    }
    return {
      colSpan: "md:col-span-2 lg:col-span-3",
      isWideTablet: true,
      isWideDesktop: true,
    };
  }

  return {
    colSpan: "md:col-span-1 lg:col-span-2",
    isWideTablet: false,
    isWideDesktop: false,
  };
}

function VariantCard({
  product,
  idx,
  total,
  reduceMotion,
  isJustAdded,
  onQuickBuy,
  onAddToCart,
}) {
  const variants = product.variants || [];
  const cheapest = getCheapestAvailableVariant(variants);
  const cheapestStock = getVariantStock(cheapest);
  const totalFlavorStock = variants.reduce(
    (sum, v) => sum + getVariantStock(v),
    0
  );
  const isAvailable = cheapestStock > 0;
  const isLowStock =
    isAvailable && cheapestStock <= LOW_STOCK_THRESHOLD;
  const palette = getFlavorPalette(product.slug);
  const sizeSummary = variants.map((v) => v.size_label).join(" · ");
  const { colSpan, isWideTablet, isWideDesktop } = getCardSpanClasses(
    idx,
    total
  );

  const layoutDirection = isWideTablet
    ? "flex-col md:flex-row"
    : isWideDesktop
    ? "flex-col lg:flex-row"
    : "flex-col";

  const mediaSizing = isWideTablet
    ? "aspect-[4/3] w-full md:w-[44%] md:aspect-auto md:min-h-[240px]"
    : isWideDesktop
    ? "aspect-[4/3] w-full lg:w-[44%] lg:aspect-auto lg:min-h-[240px]"
    : "aspect-[4/3] w-full";

  const buyPressProps = getPressProps(reduceMotion, !isAvailable);
  const cartPressProps = getPressProps(reduceMotion, !isAvailable);

  return (
    <motion.div
      className={`w-[80vw] max-w-[300px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink ${colSpan}`}
      initial={reduceMotion ? false : { y: 10 }}
      whileInView={reduceMotion ? undefined : { y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.28,
        ease: EASE.out,
        delay: reduceMotion ? 0 : idx * 0.03,
      }}
    >
      <article
        className={`group flex h-full overflow-hidden rounded-2xl border border-subtle bg-surface transition-[transform,border-color,box-shadow] duration-200 ease-out [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-1 [@media(hover:hover)_and_(pointer:fine)]:hover:border-control [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_12px_28px_rgba(23,22,20,0.08)] ${layoutDirection}`}
      >
        <div
          className={`product-photo-frame relative shrink-0 overflow-hidden bg-sand ${mediaSizing}`}
          style={{
            backgroundImage: `radial-gradient(circle at 85% 15%, color-mix(in srgb, ${palette.accent} 14%, transparent), transparent 64%)`,
          }}
        >
          <img
            src={product.image_url || "/placeholders/product-placeholder.svg"}
            alt={`Foto kemasan ${product.name}`}
            width="640"
            height="480"
            className="h-full w-full object-cover transition-transform duration-300 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]"
          />

          <span
            className={`absolute right-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
              !isAvailable
                ? "border border-control bg-surface/95 text-muted"
                : isLowStock
                ? "bg-amber-bg text-white"
                : "bg-forest text-white"
            }`}
          >
            {!isAvailable
              ? "Habis"
              : isLowStock
              ? `Sisa ${cheapestStock}`
              : `Stok ${totalFlavorStock}`}
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
              Varian {flavorLabel(product.name)}
            </p>
            <h3 className="mt-1 font-display text-xl font-bold leading-snug text-ink">
              {product.name}
            </h3>
            {product.description && (
              <p className="mt-1.5 text-xs leading-relaxed text-muted line-clamp-2 sm:text-sm">
                {product.description}
              </p>
            )}
            {sizeSummary && (
              <p className="mt-2.5 text-[11px] font-medium text-muted tabular-nums">
                Kemasan: {sizeSummary}
              </p>
            )}
          </div>

          <div className="mt-4 border-t border-subtle pt-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium text-muted tabular-nums">
                  Kemasan {cheapest?.size_label || "200 g"} ·{" "}
                  <span
                    className={
                      !isAvailable
                        ? "font-semibold text-chili-hover"
                        : isLowStock
                        ? "font-semibold text-amber-ink"
                        : "font-semibold text-forest"
                    }
                  >
                    {isAvailable ? `Sisa ${cheapestStock}` : "Habis"}
                  </span>
                </p>
                <p className="mt-0.5 text-lg font-bold text-ink tabular-nums sm:text-xl">
                  {cheapest
                    ? `Mulai ${formatRupiah(cheapest.sell_price)}`
                    : "Belum tersedia"}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <motion.button
                type="button"
                disabled={!isAvailable}
                onClick={() => onQuickBuy(product, cheapest)}
                {...buyPressProps}
                className="min-h-11 flex-1 rounded-full bg-chili px-4 py-2 text-xs font-semibold text-white hover:bg-chili-hover transition-colors disabled:bg-sand disabled:text-muted sm:text-sm"
              >
                {isAvailable ? "Beli" : "Habis"}
              </motion.button>
              <motion.button
                type="button"
                disabled={!isAvailable}
                onClick={() => onAddToCart(product, cheapest)}
                aria-label={
                  isJustAdded
                    ? `${product.name} ditambahkan ke keranjang`
                    : `Tambah ${product.name} ke Keranjang`
                }
                title="Tambah ke Keranjang"
                {...cartPressProps}
                className={`min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center rounded-full border transition-colors disabled:border-dashed disabled:bg-sand disabled:text-muted ${
                  isJustAdded
                    ? "border-forest bg-forest text-white"
                    : "border-subtle bg-canvas text-ink hover:border-control hover:bg-sand"
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isJustAdded ? (
                    <motion.span
                      key="added"
                      initial={
                        reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.7 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={
                        reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.7 }
                      }
                      transition={TRANSITION.swap}
                      className="inline-flex items-center justify-center"
                    >
                      <svg
                        viewBox="0 0 16 16"
                        className="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3.5 8.5l3 3 6-7" />
                      </svg>
                    </motion.span>
                  ) : (
                    <motion.span
                      key="add"
                      initial={
                        reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.7 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={
                        reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.7 }
                      }
                      transition={TRANSITION.swap}
                      className="inline-flex items-center justify-center"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-[18px] w-[18px]"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="9" cy="20" r="1.5" />
                        <circle cx="18" cy="20" r="1.5" />
                        <path d="M2.5 3.5h3l2.2 11.2a1.8 1.8 0 0 0 1.8 1.4h8.4a1.8 1.8 0 0 0 1.7-1.3L21 8H7.2" />
                      </svg>
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </div>
          </div>
        </div>
      </article>
    </motion.div>
  );
}

export function VarianShowcase({ products }) {
  const router = useRouter();
  const items = products.filter((p) => p.category === "varian");
  const { user, loading: authLoading } = useAuth();
  const { addItem } = useCart();
  const reduceMotion = useSafeReducedMotion();

  const addedTimerRef = useRef(0);
  const [justAddedInfo, setJustAddedInfo] = useState({ key: "", label: "" });

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const pressProps = getPressProps(reduceMotion);

  if (items.length === 0) {
    return (
      <section
        id="varian"
        aria-labelledby="varian-heading"
        className="border-y border-subtle bg-sand py-10 sm:py-12"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="rounded-2xl border border-subtle bg-surface p-6 text-sm text-muted">
            Daftar varian Cimoring sedang diperbarui. Buka{" "}
            <Link href="/katalog" className="font-semibold text-ink underline">
              halaman Katalog
            </Link>{" "}
            untuk melihat stok terbaru.
          </div>
        </div>
      </section>
    );
  }

  function handleQuickBuy(product, variant) {
    if (getVariantStock(variant) <= 0) return;
    if (authLoading) return;
    if (!user) {
      toast.info("Masuk dulu untuk membeli atau menambah produk ke keranjang.");
      router.push(`/masuk?next=${encodeURIComponent("/#varian")}`);
      return;
    }
    const added = addItem(product, variant, 1, {
      silent: true,
      allowExistingForBuyNow: true,
    });
    if (added) {
      router.push("/checkout");
    }
  }

  function handleAddToCart(product, variant) {
    if (getVariantStock(variant) <= 0) return;
    if (authLoading) return;
    if (!user) {
      toast.info("Masuk dulu untuk membeli atau menambah produk ke keranjang.");
      router.push(`/masuk?next=${encodeURIComponent("/#varian")}`);
      return;
    }
    const added = addItem(product, variant, 1);
    if (!added) return;
    const key = `${product.id}-${variant.id}`;
    setJustAddedInfo({
      key,
      label: `${product.name} (${variant.size_label}) ditambahkan ke keranjang.`,
    });
    if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => {
      setJustAddedInfo({ key: "", label: "" });
    }, 1700);
  }

  return (
    <section
      id="varian"
      aria-labelledby="varian-heading"
      className="border-y border-subtle bg-sand py-10 sm:py-12 lg:py-14"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-amber-ink">
              Etalase Resmi CimoFood
            </p>
            <h2
              id="varian-heading"
              className="mt-1.5 font-display text-3xl font-bold tracking-[-0.02em] text-ink text-balance sm:text-4xl"
            >
              Pilih Rasa &amp; Ukuran Kemasan
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted sm:text-base">
              Semua {items.length} varian Cimoring tersedia dalam pilihan ukuran
              kemasan dengan sisa stok real-time langsung di website.
            </p>
          </div>
          <MotionLink
            href="/katalog?kategori=varian"
            {...pressProps}
            className="min-h-11 inline-flex items-center gap-2 self-start rounded-full border border-subtle bg-surface px-5 text-sm font-semibold text-ink hover:border-control hover:bg-canvas transition-colors md:shrink-0"
          >
            <span>Lihat Semua di Katalog</span>
            <svg
              width="15"
              height="15"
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

        <p className="mb-2.5 text-xs font-medium text-muted md:hidden">
          Geser ke samping untuk melihat semua {items.length} varian rasa
        </p>

        <div className="rail-scroll flex gap-4 overflow-x-auto overflow-y-hidden pb-2 snap-x snap-mandatory md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:pb-0 lg:grid-cols-6">
          {items.map((product, idx) => {
            const cheapest = getCheapestAvailableVariant(product.variants);
            const cardKey = `${product.id}-${cheapest?.id || ""}`;
            return (
              <VariantCard
                key={product.id}
                product={product}
                idx={idx}
                total={items.length}
                reduceMotion={reduceMotion}
                isJustAdded={justAddedInfo.key === cardKey}
                onQuickBuy={handleQuickBuy}
                onAddToCart={handleAddToCart}
              />
            );
          })}
        </div>

        <span className="sr-only" role="status" aria-live="polite">
          {justAddedInfo.label}
        </span>
      </div>
    </section>
  );
}
