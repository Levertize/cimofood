"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { toast } from "sonner";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { formatRupiah } from "@/lib/pricing";
import {
  SPRING,
  TRANSITION,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import { SlidingRupiah } from "./motion/MotionPrimitives";
import {
  CatalogCornerMotif,
  EmptyCatalogIllustration,
  HampersMiniIcon,
} from "./motion/CatalogArt";
import { FlavorMini, flavorLabel, getFlavorPalette } from "./FlavorArt";
import { useAuth } from "./AuthProvider";
import { useCart } from "./CartProvider";

function getVariantStock(v) {
  if (!v) return 0;
  if (v.stock_qty !== undefined && v.stock_qty !== null) {
    return Math.max(0, Math.round(Number(v.stock_qty)));
  }
  return v.is_available ? 20 : 0;
}

function getCatalogCardLayout(idx, total) {
  if (total === 1) {
    return {
      colSpan: "md:col-span-2 lg:col-span-6",
      isSpotlight: true,
      layoutDirection: "flex-col md:flex-row",
      mediaSizing:
        "aspect-[4/3] w-full md:w-[48%] md:aspect-auto md:min-h-[340px]",
    };
  }

  if (total === 2 || total === 4) {
    return {
      colSpan: "md:col-span-1 lg:col-span-3",
      isSpotlight: false,
      layoutDirection: "flex-col",
      mediaSizing: "aspect-[4/3] w-full",
    };
  }

  if (total === 3) {
    if (idx === 2) {
      return {
        colSpan: "md:col-span-2 lg:col-span-2",
        isSpotlight: false,
        layoutDirection: "flex-col md:flex-row lg:flex-col",
        mediaSizing:
          "aspect-[4/3] w-full md:w-[44%] md:aspect-auto md:min-h-[250px] lg:w-full lg:aspect-[4/3] lg:min-h-0",
      };
    }
    return {
      colSpan: "md:col-span-1 lg:col-span-2",
      isSpotlight: false,
      layoutDirection: "flex-col",
      mediaSizing: "aspect-[4/3] w-full",
    };
  }

  if (total === 5) {
    if (idx === 3) {
      return {
        colSpan: "md:col-span-1 lg:col-span-3",
        isSpotlight: false,
        layoutDirection: "flex-col lg:flex-row",
        mediaSizing:
          "aspect-[4/3] w-full lg:w-[45%] lg:aspect-auto lg:min-h-[280px]",
      };
    }
    if (idx === 4) {
      return {
        colSpan: "md:col-span-2 lg:col-span-3",
        isSpotlight: false,
        layoutDirection: "flex-col md:flex-row",
        mediaSizing:
          "aspect-[4/3] w-full md:w-[45%] md:aspect-auto md:min-h-[260px]",
      };
    }
  }

  return {
    colSpan: "md:col-span-1 lg:col-span-2",
    isSpotlight: false,
    layoutDirection: "flex-col",
    mediaSizing: "aspect-[4/3] w-full",
  };
}

function getSizeSummaryRange(products) {
  const varianVariants = products
    .filter((p) => p.category === "varian")
    .flatMap((p) => p.variants || [])
    .filter((v) => v.weight_grams > 0)
    .sort((a, b) => a.weight_grams - b.weight_grams);

  if (varianVariants.length === 0) return "Beragam ukuran";
  const smallest = varianVariants[0].size_label;
  const largest = varianVariants[varianVariants.length - 1].size_label;
  return smallest === largest ? smallest : `${smallest} s.d. ${largest}`;
}

export function CatalogView({ products, packingFee }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("kategori") || "semua";

  const [category, setCategory] = useState(
    ["semua", "varian", "hampers"].includes(initialCategory)
      ? initialCategory
      : "semua"
  );
  const [query, setQuery] = useState(searchParams.get("cari") || "");
  const [selectedSizes, setSelectedSizes] = useState(() => {
    const map = {};
    for (const p of products) {
      const firstAvail =
        (p.variants || []).find((v) => getVariantStock(v) > 0) ||
        p.variants?.[0];
      if (firstAvail) map[p.id] = firstAvail.id;
    }
    return map;
  });

  const { user, loading: authLoading } = useAuth();
  const { addItem, totalCount, subtotal, setDrawerOpen } = useCart();
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);
  const [gridRef] = useAutoAnimate({
    duration: 240,
    easing: "ease-out",
  });

  const addedTimerRef = useRef(0);
  const [justAddedKey, setJustAddedKey] = useState("");

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const counts = useMemo(() => {
    let varian = 0;
    let hampers = 0;
    for (const p of products) {
      if (p.category === "varian") varian += 1;
      else if (p.category === "hampers") hampers += 1;
    }
    return {
      semua: products.length,
      varian,
      hampers,
    };
  }, [products]);

  const sizeRangeText = useMemo(() => getSizeSummaryRange(products), [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== "semua" && p.category !== category) return false;
      if (!q) return true;
      const matchName = String(p.name || "").toLowerCase().includes(q);
      const matchDesc = String(p.description || "").toLowerCase().includes(q);
      const matchSize = (p.variants || []).some((v) =>
        String(v.size_label || "").toLowerCase().includes(q)
      );
      return matchName || matchDesc || matchSize;
    });
  }, [products, category, query]);

  const hasActiveFilter = category !== "semua" || query.trim().length > 0;
  const hasActiveCart = !authLoading && Boolean(user) && totalCount > 0;

  const returnPath = useMemo(() => {
    const params = new URLSearchParams();
    if (category && category !== "semua") {
      params.set("kategori", category);
    }
    const trimmedQuery = query.trim();
    if (trimmedQuery) {
      params.set("cari", trimmedQuery);
    }
    const qs = params.toString();
    return qs ? `/katalog?${qs}` : "/katalog";
  }, [category, query]);

  const loginRedirectHref = `/masuk?next=${encodeURIComponent(returnPath)}`;

  function handleBuyNow(product, variant) {
    if (getVariantStock(variant) <= 0) return;
    if (authLoading) return;
    if (!user) {
      toast.info("Masuk dulu untuk membeli atau menambah produk ke keranjang.");
      router.push(loginRedirectHref);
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
      router.push(loginRedirectHref);
      return;
    }
    const added = addItem(product, variant, 1);
    if (!added) return;
    const key = `${product.id}-${variant.id}`;
    setJustAddedKey(key);
    if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => {
      setJustAddedKey("");
    }, 1600);
  }

  function resetFilters() {
    setQuery("");
    setCategory("semua");
  }

  const catalogFacts = [
    { label: "Varian rasa", value: `${counts.varian} rasa asli` },
    { label: "Pilihan kemasan", value: sizeRangeText },
    {
      label: "Packing 4 lapis",
      value: `${formatRupiah(packingFee)} / order`,
    },
  ];

  const categoryTabs = [
    { id: "semua", label: "Semua", count: counts.semua },
    { id: "varian", label: "Varian Rasa", count: counts.varian },
    { id: "hampers", label: "Paket Hampers", count: counts.hampers },
  ];

  return (
    <div className="relative overflow-x-clip">
      <CatalogCornerMotif />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <header className="flex flex-col gap-6 border-b border-subtle pb-7 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-bold leading-[1.1] tracking-[-0.02em] text-ink text-balance sm:text-4xl lg:text-[2.75rem]">
              Katalog Cimoring &amp; Hampers
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              Pilih varian rasa dan ukuran kemasan sesuai sisa stok yang
              tersedia, lalu langsung checkout di website atau kumpulkan
              beberapa rasa di keranjang.
            </p>

            <dl className="mt-6 grid max-w-lg grid-cols-3 gap-4 border-t border-subtle pt-4">
              {catalogFacts.map((fact, idx) => (
                <div
                  key={fact.label}
                  className={idx === 0 ? "" : "border-l border-subtle pl-4"}
                >
                  <dt className="text-xs text-muted">{fact.label}</dt>
                  <dd className="mt-0.5 text-sm font-semibold leading-snug text-ink tabular-nums">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <AnimatePresence initial={false}>
            {hasActiveCart && (
              <motion.button
                key="header-cart-trigger"
                type="button"
                onClick={() => setDrawerOpen(true)}
                initial={
                  reduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                transition={TRANSITION.swap}
                {...pressProps}
                className="min-h-11 inline-flex shrink-0 items-center gap-3 self-start rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition-opacity md:self-end"
              >
                <span>Keranjang ({totalCount})</span>
                <span
                  aria-hidden="true"
                  className="h-3.5 w-px bg-white/30"
                />
                <span className="tabular-nums">
                  <SlidingRupiah amount={subtotal} />
                </span>
              </motion.button>
            )}
          </AnimatePresence>
        </header>

        <section
          aria-label="Filter dan pencarian produk"
          className="mt-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
        >
          <LayoutGroup id="catalog-category-tabs">
            <div
              role="tablist"
              aria-label="Filter kategori produk"
              className="flex w-full items-center gap-1 rounded-xl border border-subtle bg-surface p-1.5 sm:inline-flex sm:w-auto"
            >
              {categoryTabs.map((tab) => {
                const active = category === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(tab.id)}
                    {...pressProps}
                    className={`relative min-h-11 flex-1 whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-colors sm:flex-none sm:px-4 sm:text-sm ${
                      active ? "text-canvas" : "text-ink hover:bg-sand/70"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="catalog-active-tab"
                        transition={SPRING.selection}
                        className="absolute inset-0 rounded-lg bg-ink"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center justify-center gap-1.5 sm:gap-2">
                      <span>{tab.label}</span>
                      <span
                        className={`text-[11px] font-medium tabular-nums sm:text-xs ${
                          active ? "text-canvas/75" : "text-muted"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </LayoutGroup>

          <div className="w-full md:max-w-xs">
            <label
              htmlFor="catalog-search"
              className="block text-xs font-semibold text-muted"
            >
              Cari varian rasa atau ukuran
            </label>
            <div className="relative mt-1.5">
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              >
                <circle cx="9" cy="9" r="6" />
                <path d="M13.5 13.5 L17.5 17.5" />
              </svg>
              <input
                id="catalog-search"
                type="text"
                inputMode="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ketik pedas, balado, 500 g..."
                className="min-h-11 w-full rounded-md border border-control bg-surface pl-10 pr-11 text-sm text-ink placeholder:text-muted"
              />
              <AnimatePresence initial={false}>
                {query.length > 0 && (
                  <motion.button
                    key="clear-search"
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Hapus kata kunci pencarian"
                    initial={
                      reduceMotion
                        ? { opacity: 1 }
                        : { opacity: 0, scale: 0.85 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    exit={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.85 }
                    }
                    transition={TRANSITION.swap}
                    className="absolute right-0.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-ink transition-colors"
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      aria-hidden="true"
                      className="h-3.5 w-3.5"
                    >
                      <path d="M4 4l8 8M12 4l-8 8" />
                    </svg>
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <p className="tabular-nums">
            Menampilkan{" "}
            <span className="font-semibold text-ink">{filtered.length}</span>{" "}
            dari{" "}
            <span className="font-semibold text-ink">{products.length}</span>{" "}
            produk
            {query.trim() ? ` untuk "${query.trim()}"` : ""}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-11 px-1 font-semibold text-ink underline underline-offset-4 hover:text-chili-hover transition-colors"
            >
              Reset filter
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-subtle bg-surface px-6 py-12 text-center">
            <EmptyCatalogIllustration />
            <p className="mt-4 font-display text-xl font-bold text-ink sm:text-2xl">
              {query.trim()
                ? `Varian "${query.trim()}" belum ditemukan`
                : "Belum ada produk pada kategori ini"}
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Coba kata kunci lain seperti pedas, balado, original, barbecue,
              atau kembali ke semua produk yang tersedia.
            </p>
            <motion.button
              type="button"
              onClick={resetFilters}
              {...pressProps}
              className="mt-6 min-h-11 rounded-full bg-ink px-6 text-sm font-semibold text-canvas hover:opacity-90 transition-opacity"
            >
              Tampilkan Semua Produk
            </motion.button>
          </div>
        ) : (
          <div
            ref={gridRef}
            className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-6"
          >
            {filtered.map((product, idx) => {
              const variants = product.variants || [];
              const selectedVar =
                variants.find((v) => v.id === selectedSizes[product.id]) ||
                variants[0];
              const selectedStock = getVariantStock(selectedVar);
              const isSelectedAvailable = selectedStock > 0;
              const isSelectedLow =
                isSelectedAvailable && selectedStock <= LOW_STOCK_THRESHOLD;
              const isJustAdded =
                justAddedKey === `${product.id}-${selectedVar?.id || ""}`;
              const isHampers = product.category === "hampers";
              const palette = getFlavorPalette(product.slug);
              const { colSpan, isSpotlight, layoutDirection, mediaSizing } =
                getCatalogCardLayout(idx, filtered.length);

              return (
                <article
                  key={product.id}
                  className={`group flex h-full overflow-hidden rounded-2xl border border-subtle transition-[transform,border-color,box-shadow] duration-200 ease-out [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-1 [@media(hover:hover)_and_(pointer:fine)]:hover:border-control [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_14px_30px_rgba(23,22,20,0.08)] ${
                    isHampers ? "bg-sand/55" : "bg-surface"
                  } ${colSpan} ${layoutDirection}`}
                >
                  <div
                    className={`relative shrink-0 overflow-hidden bg-sand ${mediaSizing}`}
                    style={{
                      backgroundImage: `radial-gradient(circle at 85% 15%, color-mix(in srgb, ${palette.accent} 18%, transparent), transparent 64%)`,
                    }}
                  >
                    <img
                      src={
                        product.image_url ||
                        "/placeholders/product-placeholder.svg"
                      }
                      alt={`Foto ${product.name}`}
                      width="640"
                      height="480"
                      fetchPriority={idx === 0 ? "high" : undefined}
                      className="h-full w-full object-cover transition-transform duration-300 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]"
                    />

                    <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface/95 py-1 pl-1.5 pr-2.5 text-xs font-semibold text-ink">
                      {isHampers ? (
                        <>
                          <HampersMiniIcon className="h-4 w-4 shrink-0" />
                          <span>Paket Bundling</span>
                        </>
                      ) : (
                        <>
                          <FlavorMini
                            slug={product.slug}
                            className="h-4 w-5 shrink-0"
                          />
                          <span>{flavorLabel(product.name)}</span>
                        </>
                      )}
                    </div>

                    {selectedVar && (
                      <span
                        className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                          !isSelectedAvailable
                            ? "border border-control bg-surface/95 text-muted"
                            : isSelectedLow
                            ? "bg-amber-bg text-white"
                            : "bg-forest text-white"
                        }`}
                      >
                        {!isSelectedAvailable
                          ? "Stok Habis"
                          : isSelectedLow
                          ? `Sisa ${selectedStock}`
                          : `Stok ${selectedStock}`}
                      </span>
                    )}
                  </div>

                  <div
                    className={`flex flex-1 flex-col justify-between ${
                      isSpotlight ? "p-6 sm:p-8" : "p-5"
                    }`}
                  >
                    <div>
                      <h2
                        className={`font-display font-bold leading-snug text-ink ${
                          isSpotlight ? "text-2xl sm:text-3xl" : "text-xl"
                        }`}
                      >
                        {product.name}
                      </h2>

                      {product.description && (
                        <p className="mt-2 text-sm leading-relaxed text-muted">
                          {product.description}
                        </p>
                      )}

                      <div className="mt-5">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-xs font-semibold text-ink">
                            Ukuran Kemasan
                          </p>
                          <p
                            className={`text-[11px] font-semibold tabular-nums ${
                              !isSelectedAvailable
                                ? "text-chili-hover"
                                : isSelectedLow
                                ? "text-amber-ink"
                                : "text-forest"
                            }`}
                          >
                            {!isSelectedAvailable
                              ? "Stok habis"
                              : `Sisa stok: ${selectedStock}`}
                          </p>
                        </div>

                        <LayoutGroup
                          id={`sizes-${product.id}-${filtered.length}`}
                        >
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {variants.map((v) => {
                              const isSelected = v.id === selectedVar?.id;
                              const isUnavailable = getVariantStock(v) <= 0;
                              return (
                                <motion.button
                                  key={v.id}
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={() =>
                                    setSelectedSizes((prev) => ({
                                      ...prev,
                                      [product.id]: v.id,
                                    }))
                                  }
                                  {...pressProps}
                                  className={`relative min-h-11 rounded-md border px-3 text-xs font-semibold transition-colors ${
                                    isSelected
                                      ? "border-ink text-canvas"
                                      : isUnavailable
                                      ? "border-subtle bg-canvas/70 text-muted hover:border-control"
                                      : "border-control bg-canvas text-ink hover:bg-sand"
                                  }`}
                                >
                                  {isSelected && (
                                    <motion.span
                                      layoutId={`size-pill-${product.id}-${filtered.length}`}
                                      transition={SPRING.selection}
                                      className="absolute inset-0 rounded-[5px] bg-ink"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span
                                    className={`relative z-10 tabular-nums ${
                                      isUnavailable ? "line-through" : ""
                                    }`}
                                  >
                                    {v.size_label}
                                  </span>
                                </motion.button>
                              );
                            })}
                          </div>
                        </LayoutGroup>
                      </div>
                    </div>

                    {selectedVar && (
                      <div className="mt-5 space-y-3.5 border-t border-subtle pt-4">
                        <div>
                          <p className="text-xs text-muted">
                            Harga ({selectedVar.size_label})
                          </p>
                          <div
                            className={`mt-0.5 font-bold text-ink ${
                              isSpotlight ? "text-2xl" : "text-xl"
                            }`}
                          >
                            <SlidingRupiah amount={selectedVar.sell_price} />
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <motion.button
                            type="button"
                            disabled={!isSelectedAvailable}
                            onClick={() => handleBuyNow(product, selectedVar)}
                            {...getPressProps(
                              reduceMotion,
                              !isSelectedAvailable
                            )}
                            className="min-h-11 flex-1 rounded-full bg-chili px-4 py-2 text-sm font-semibold text-white hover:bg-chili-hover transition-colors disabled:bg-sand disabled:text-muted"
                          >
                            {isSelectedAvailable ? "Beli Produk" : "Stok Habis"}
                          </motion.button>
                          <motion.button
                            type="button"
                            disabled={!isSelectedAvailable}
                            onClick={() =>
                              handleAddToCart(product, selectedVar)
                            }
                            {...getPressProps(
                              reduceMotion,
                              !isSelectedAvailable
                            )}
                            className={`min-h-11 inline-flex items-center justify-center rounded-full border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${
                              isJustAdded
                                ? "border-forest bg-forest text-white"
                                : "border-control bg-canvas text-ink hover:bg-sand"
                            }`}
                          >
                            <AnimatePresence mode="wait" initial={false}>
                              {isJustAdded ? (
                                <motion.span
                                  key="added"
                                  initial={
                                    reduceMotion
                                      ? { opacity: 0 }
                                      : { opacity: 0, y: 6 }
                                  }
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={
                                    reduceMotion
                                      ? { opacity: 0 }
                                      : { opacity: 0, y: -6 }
                                  }
                                  transition={TRANSITION.swap}
                                  className="inline-flex items-center gap-1.5"
                                >
                                  <svg
                                    viewBox="0 0 16 16"
                                    className="h-3.5 w-3.5"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <path d="M3.5 8.5l3 3 6-7" />
                                  </svg>
                                  <span>Ditambahkan</span>
                                </motion.span>
                              ) : (
                                <motion.span
                                  key="add"
                                  initial={
                                    reduceMotion
                                      ? { opacity: 0 }
                                      : { opacity: 0, y: -6 }
                                  }
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={
                                    reduceMotion
                                      ? { opacity: 0 }
                                      : { opacity: 0, y: 6 }
                                  }
                                  transition={TRANSITION.swap}
                                >
                                  + Keranjang
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </motion.button>
                        </div>

                        {selectedVar.stock_note && (
                          <p className="text-xs text-amber-ink">
                            {selectedVar.stock_note}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <section
          aria-label="Ringkasan belanja katalog"
          className="mt-10 rounded-2xl border border-subtle bg-sand/80 p-5 sm:p-6"
        >
          {hasActiveCart ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-forest">
                  Keranjang Belanja Aktif
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <p className="font-display text-lg font-bold text-ink tabular-nums sm:text-xl">
                    {totalCount} item siap dipesan
                  </p>
                  <span aria-hidden="true" className="text-sm text-muted">
                    /
                  </span>
                  <div className="text-lg font-bold text-ink sm:text-xl">
                    <SlidingRupiah amount={subtotal} />
                  </div>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                  Biaya packing aman 4 lapis ({formatRupiah(packingFee)}) cukup
                  dihitung sekali per pesanan.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <motion.button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  {...pressProps}
                  className="min-h-11 inline-flex items-center justify-center rounded-full border border-control bg-surface px-5 text-sm font-semibold text-ink hover:bg-canvas transition-colors"
                >
                  Lihat Keranjang
                </motion.button>
                <Link
                  href="/checkout"
                  className="min-h-11 inline-flex items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-canvas hover:opacity-90 transition-opacity"
                >
                  Lanjut ke Checkout
                </Link>
              </div>
            </div>
          ) : !user ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-ink sm:text-xl">
                  Masuk dulu untuk membuka keranjang &amp; memesan
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  Login akun CimoFood agar pilihan rasa, alamat pengantaran, dan
                  riwayat pesanan langsung tersimpan di akunmu. Biaya packing 4
                  lapis ({formatRupiah(packingFee)}) cukup dihitung sekali per
                  pesanan.
                </p>
              </div>
              <Link
                href={loginRedirectHref}
                className="min-h-11 inline-flex shrink-0 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-canvas hover:opacity-90 transition-opacity"
              >
                Masuk untuk Mulai Belanja
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-ink sm:text-xl">
                  Pesan lebih dari satu varian sekaligus?
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  Kumpulkan pilihan rasa di keranjang terlebih dahulu supaya
                  biaya packing 4 lapis ({formatRupiah(packingFee)}) dihitung
                  sekali, lalu selesaikan transaksi langsung di halaman
                  checkout.
                </p>
              </div>
              <Link
                href="/checkout"
                className="min-h-11 inline-flex shrink-0 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-canvas hover:opacity-90 transition-opacity"
              >
                Lanjut dari Keranjang
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
