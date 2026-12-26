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
import { EmptyCatalogIllustration } from "./motion/CatalogArt";
import { useAuth } from "./AuthProvider";
import { useCart } from "./CartProvider";

function getVariantStock(v) {
  if (!v) return 0;
  if (v.stock_qty !== undefined && v.stock_qty !== null) {
    return Math.max(0, Math.round(Number(v.stock_qty)));
  }
  return v.is_available ? 20 : 0;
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
    duration: 220,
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
  const isSingleResult = filtered.length === 1;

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

  const categoryTabs = [
    { id: "semua", label: "Semua", count: counts.semua },
    { id: "varian", label: "Varian Rasa", count: counts.varian },
    { id: "hampers", label: "Paket Hampers", count: counts.hampers },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="border-b border-subtle pb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-semibold leading-[1.12] tracking-[-0.02em] text-ink text-balance sm:text-4xl">
              Katalog Cimoring &amp; Hampers
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[15px]">
              Pilih varian rasa dan ukuran kemasan sesuai stok real-time dari
              rumah produksi Purwokerto.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 lg:items-end">
            <p className="text-xs font-medium text-forest tabular-nums sm:text-[13px]">
              {counts.varian} Varian Rasa &middot; {sizeRangeText} &middot;
              Packing 4 Lapis {formatRupiah(packingFee)}/order
            </p>

            <AnimatePresence initial={false}>
              {hasActiveCart && (
                <motion.button
                  key="header-cart-trigger"
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  initial={
                    reduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  transition={TRANSITION.swap}
                  {...pressProps}
                  className="min-h-11 inline-flex shrink-0 items-center gap-2.5 rounded-full border border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-control hover:bg-sand sm:text-sm"
                >
                  <span
                    className="h-2 w-2 rounded-full bg-forest"
                    aria-hidden="true"
                  />
                  <span>Keranjang ({totalCount})</span>
                  <span aria-hidden="true" className="h-3.5 w-px bg-subtle" />
                  <span className="tabular-nums text-forest">
                    <SlidingRupiah amount={subtotal} />
                  </span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <section
        aria-label="Filter dan pencarian produk"
        className="mt-6 flex flex-col gap-3.5 md:flex-row md:items-center md:justify-between"
      >
        <LayoutGroup id="catalog-category-tabs">
          <div
            role="tablist"
            aria-label="Filter kategori produk"
            className="flex w-full items-center gap-1 rounded-full border border-subtle bg-sand/75 p-1 sm:inline-flex sm:w-auto"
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
                  className={`relative min-h-11 flex-1 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold transition-colors sm:flex-none sm:px-4 sm:text-sm ${
                    active ? "text-canvas" : "text-muted hover:text-ink"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="catalog-active-tab"
                      transition={SPRING.selection}
                      className="absolute inset-0 rounded-full bg-ink"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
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

        <div className="relative w-full md:w-72 lg:w-80">
          <label htmlFor="catalog-search" className="sr-only">
            Cari varian rasa atau ukuran
          </label>
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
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
            placeholder="Cari rasa atau ukuran..."
            className="min-h-11 w-full rounded-full border border-subtle bg-surface pl-10 pr-11 text-sm text-ink placeholder:text-muted transition-colors hover:border-control focus:border-forest"
          />
          <AnimatePresence initial={false}>
            {query.length > 0 && (
              <motion.button
                key="clear-search"
                type="button"
                onClick={() => setQuery("")}
                aria-label="Hapus kata kunci pencarian"
                initial={
                  reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.85 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={
                  reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 }
                }
                transition={TRANSITION.swap}
                className="absolute right-0.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"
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
      </section>

      {hasActiveFilter && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <p className="tabular-nums">
            Menampilkan{" "}
            <span className="font-semibold text-ink">{filtered.length}</span>{" "}
            dari{" "}
            <span className="font-semibold text-ink">{products.length}</span>{" "}
            produk
            {query.trim() ? ` untuk "${query.trim()}"` : ""}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="min-h-11 px-1 font-semibold text-ink underline underline-offset-4 transition-colors hover:text-chili-hover"
          >
            Reset filter
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-subtle bg-surface px-6 py-12 text-center">
          <EmptyCatalogIllustration />
          <p className="mt-4 font-display text-xl font-semibold text-ink sm:text-2xl">
            {query.trim()
              ? `Varian "${query.trim()}" belum ditemukan`
              : "Belum ada produk pada kategori ini"}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Coba kata kunci lain seperti pedas, balado, original, barbecue, atau
            kembali ke semua produk yang tersedia.
          </p>
          <motion.button
            type="button"
            onClick={resetFilters}
            {...pressProps}
            className="mt-6 min-h-11 rounded-full bg-ink px-6 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
          >
            Tampilkan Semua Produk
          </motion.button>
        </div>
      ) : (
        <div
          ref={gridRef}
          className={`mt-6 grid gap-6 ${
            isSingleResult
              ? "grid-cols-1"
              : "grid-cols-1 items-stretch sm:grid-cols-2 lg:grid-cols-3"
          }`}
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

            return (
              <article
                key={product.id}
                className={`group flex h-full overflow-hidden rounded-2xl border border-subtle bg-surface transition-[border-color,box-shadow] duration-200 ease-out [@media(hover:hover)_and_(pointer:fine)]:hover:border-control [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_10px_28px_rgba(23,22,20,0.07)] ${
                  isSingleResult
                    ? "max-w-3xl flex-col sm:flex-row"
                    : "flex-col"
                }`}
              >
                <div
                  className={`relative shrink-0 overflow-hidden bg-sand product-photo-frame ${
                    isSingleResult
                      ? "aspect-[4/3] w-full sm:aspect-auto sm:min-h-[300px] sm:w-[46%]"
                      : "aspect-[4/3] w-full"
                  }`}
                >
                  <img
                    src={
                      product.image_url ||
                      "/placeholders/product-placeholder.svg"
                    }
                    alt={product.name}
                    width="640"
                    height="480"
                    fetchPriority={idx === 0 ? "high" : undefined}
                    className="h-full w-full object-cover transition-transform duration-300 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
                  />

                  {selectedVar && (
                    <span
                      className={`absolute right-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums backdrop-blur-[2px] ${
                        !isSelectedAvailable
                          ? "border-control bg-surface/95 text-muted"
                          : isSelectedLow
                          ? "border-subtle bg-surface/95 text-amber-ink"
                          : "border-subtle bg-surface/95 text-forest"
                      }`}
                    >
                      {!isSelectedAvailable
                        ? "Habis"
                        : isSelectedLow
                        ? `Sisa ${selectedStock}`
                        : `Stok ${selectedStock}`}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex flex-col gap-3.5 p-5 sm:p-6">
                    <div>
                      <h2 className="font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-ink">
                        {product.name}
                      </h2>
                      {product.description && (
                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
                          {product.description}
                        </p>
                      )}
                    </div>

                    <div
                      role="group"
                      aria-label={`Ukuran ${product.name}`}
                      className="flex flex-wrap gap-1.5"
                    >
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
                            className={`min-h-9 rounded-lg border px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                              isSelected
                                ? "border-ink bg-ink text-canvas"
                                : isUnavailable
                                ? "border-dashed border-control bg-sand text-muted hover:border-ink"
                                : "border-subtle bg-canvas text-ink hover:border-control"
                            }`}
                          >
                            <span className={isUnavailable ? "line-through" : ""}>
                              {v.size_label}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {selectedVar && (
                    <div className="flex flex-col gap-3 border-t border-subtle px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="text-lg font-bold text-ink tabular-nums sm:text-xl">
                          <SlidingRupiah amount={selectedVar.sell_price} />
                        </div>
                        <span
                          className={`text-xs tabular-nums ${
                            !isSelectedAvailable
                              ? "font-semibold text-chili-hover"
                              : isSelectedLow
                              ? "font-semibold text-amber-ink"
                              : "text-muted"
                          }`}
                        >
                          {!isSelectedAvailable
                            ? "Habis"
                            : isSelectedLow
                            ? "Stok menipis"
                            : `Sisa ${selectedStock}`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <motion.button
                          type="button"
                          disabled={!isSelectedAvailable}
                          onClick={() => handleBuyNow(product, selectedVar)}
                          {...getPressProps(reduceMotion, !isSelectedAvailable)}
                          className="min-h-11 flex-1 rounded-full bg-chili px-4 text-sm font-semibold text-white transition-colors hover:bg-chili-hover disabled:bg-sand disabled:text-muted"
                        >
                          {isSelectedAvailable ? "Beli" : "Stok Habis"}
                        </motion.button>

                        <motion.button
                          type="button"
                          disabled={!isSelectedAvailable}
                          onClick={() => handleAddToCart(product, selectedVar)}
                          aria-label={
                            isJustAdded
                              ? `${product.name} ditambahkan ke keranjang`
                              : `Tambah ${product.name} ke keranjang`
                          }
                          title="Tambah ke Keranjang"
                          {...getPressProps(reduceMotion, !isSelectedAvailable)}
                          className={`min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center rounded-full border transition-colors disabled:border-subtle disabled:bg-sand disabled:text-muted ${
                            isJustAdded
                              ? "border-forest bg-forest text-white"
                              : "border-subtle bg-canvas text-ink hover:border-control hover:bg-sand"
                          }`}
                        >
                          <AnimatePresence mode="wait" initial={false}>
                            {isJustAdded ? (
                              <motion.svg
                                key="added-check"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                                className="h-5 w-5"
                                initial={
                                  reduceMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, scale: 0.75 }
                                }
                                animate={{ opacity: 1, scale: 1 }}
                                exit={
                                  reduceMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, scale: 0.75 }
                                }
                                transition={TRANSITION.swap}
                              >
                                <path d="M5 13l4 4L19 7" />
                              </motion.svg>
                            ) : (
                              <motion.svg
                                key="cart-icon"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.75"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                                className="h-5 w-5"
                                initial={
                                  reduceMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, scale: 0.8 }
                                }
                                animate={{ opacity: 1, scale: 1 }}
                                exit={
                                  reduceMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, scale: 0.8 }
                                }
                                transition={TRANSITION.swap}
                              >
                                <circle cx="9" cy="21" r="1" />
                                <circle cx="20" cy="21" r="1" />
                                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                              </motion.svg>
                            )}
                          </AnimatePresence>
                        </motion.button>
                      </div>

                      {selectedVar.stock_note && (
                        <p className="text-xs leading-snug text-amber-ink">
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
        className="mt-10 rounded-2xl border border-subtle bg-sand/70 p-5 sm:p-6"
      >
        {hasActiveCart ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-forest">
                Keranjang Belanja Aktif
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <p className="font-display text-lg font-semibold text-ink tabular-nums sm:text-xl">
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
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <motion.button
                type="button"
                onClick={() => setDrawerOpen(true)}
                {...pressProps}
                className="min-h-11 inline-flex items-center justify-center rounded-full border border-subtle bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:border-control hover:bg-canvas"
              >
                Lihat Keranjang
              </motion.button>
              <Link
                href="/checkout"
                className="min-h-11 inline-flex items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
              >
                Lanjut ke Checkout
              </Link>
            </div>
          </div>
        ) : !user ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink sm:text-xl">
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
              className="min-h-11 inline-flex shrink-0 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
            >
              Masuk untuk Mulai Belanja
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink sm:text-xl">
                Pesan lebih dari satu varian sekaligus?
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Kumpulkan pilihan rasa di keranjang terlebih dahulu supaya biaya
                packing 4 lapis ({formatRupiah(packingFee)}) dihitung sekali,
                lalu selesaikan transaksi langsung di halaman checkout.
              </p>
            </div>
            <Link
              href="/checkout"
              className="min-h-11 inline-flex shrink-0 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
            >
              Lanjut dari Keranjang
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
