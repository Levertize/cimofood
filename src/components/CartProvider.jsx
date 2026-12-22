"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { toast } from "sonner";
import { formatRupiah } from "@/lib/pricing";
import {
  EASE,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import { SlidingRupiah } from "./motion/MotionPrimitives";

const STORAGE_KEY = "cimofood_cart_v1";
const CART_EVENT = "cimofood-cart-change";
const CartContext = createContext(null);

function subscribeCart(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(CART_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CART_EVENT, callback);
  };
}

function getCartSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) || "[]";
  } catch {
    return "[]";
  }
}

function getServerCartSnapshot() {
  return "[]";
}

function writeCartStorage(nextItems) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Abaikan jika penyimpanan browser penuh atau diblokir
  }
}

function resolveVariantStock(variant) {
  if (variant?.stock_qty !== undefined && variant?.stock_qty !== null) {
    return Math.max(0, Math.round(Number(variant.stock_qty)));
  }
  return variant?.is_available ? 20 : 0;
}

function AnimatedCartList({ items, reduceMotion, updateQuantity }) {
  const [listRef] = useAutoAnimate({
    duration: 220,
    easing: "ease-out",
  });
  const pressProps = getPressProps(reduceMotion);

  return (
    <ul ref={listRef} className="space-y-3">
      {items.map((item) => {
        const hasStockCap =
          typeof item.stockQty === "number" && item.stockQty > 0;
        const atMaxStock = hasStockCap && item.quantity >= item.stockQty;

        return (
          <li
            key={item.variantId}
            className="flex items-center justify-between gap-3 rounded-xl border border-subtle bg-canvas p-4"
          >
            <div className="min-w-0">
              <p className="font-semibold text-ink">{item.productName}</p>
              <p className="text-sm text-muted">
                {item.sizeLabel} ({formatRupiah(item.sellPrice)})
              </p>
              {hasStockCap && (
                <p className="mt-0.5 text-xs text-muted tabular-nums">
                  Sisa stok: {item.stockQty}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <motion.button
                type="button"
                onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                aria-label={`Kurangi jumlah ${item.productName}`}
                {...pressProps}
                className="min-h-11 min-w-11 rounded-md border border-control bg-surface font-semibold text-ink hover:bg-sand transition-colors"
              >
                -
              </motion.button>
              <span className="w-7 text-center text-sm font-semibold tabular-nums">
                {item.quantity}
              </span>
              <motion.button
                type="button"
                disabled={atMaxStock}
                onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                aria-label={`Tambah jumlah ${item.productName}`}
                {...getPressProps(reduceMotion, atMaxStock)}
                className="min-h-11 min-w-11 rounded-md border border-control bg-surface font-semibold text-ink hover:bg-sand transition-colors disabled:opacity-40"
              >
                +
              </motion.button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function CartProvider({ children }) {
  const rawCart = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    getServerCartSnapshot
  );

  const items = useMemo(() => {
    try {
      const parsed = JSON.parse(rawCart);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [rawCart]);

  const reduceMotion = useSafeReducedMotion();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cartPulse, setCartPulse] = useState(0);
  const drawerRef = useRef(null);
  const lastFocusedRef = useRef(null);

  useEffect(() => {
    if (!drawerOpen) return;
    lastFocusedRef.current = document.activeElement;
    const panel = drawerRef.current;
    const closeBtn = panel?.querySelector("button[data-close-drawer]");
    closeBtn?.focus();

    function onKeyDown(e) {
      if (e.key === "Escape") {
        setDrawerOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (lastFocusedRef.current instanceof HTMLElement) {
        lastFocusedRef.current.focus();
      }
    };
  }, [drawerOpen]);

  function addItem(product, variant, qty = 1, options = {}) {
    const availableStock = resolveVariantStock(variant);
    if (availableStock <= 0) {
      toast.error(`${product.name} (${variant.size_label}) sedang habis.`);
      return false;
    }

    const existing = items.find((it) => it.variantId === variant.id);
    const currentQty = existing ? existing.quantity : 0;

    if (currentQty >= availableStock) {
      if (options.allowExistingForBuyNow) {
        return true;
      }
      toast.warning(
        `Stok ${product.name} (${variant.size_label}) hanya tersisa ${availableStock}.`,
        { id: `cart-limit-${variant.id}` }
      );
      return false;
    }

    const cappedQty = Math.min(availableStock, 99, currentQty + qty);
    const next = existing
      ? items.map((it) =>
          it.variantId === variant.id
            ? {
                ...it,
                quantity: cappedQty,
                stockQty: availableStock,
                sellPrice: variant.sell_price,
              }
            : it
        )
      : [
          ...items,
          {
            variantId: variant.id,
            productId: product.id,
            productName: product.name,
            imageUrl:
              product.image_url || "/placeholders/product-placeholder.svg",
            sizeLabel: variant.size_label,
            weightGrams: variant.weight_grams,
            sellPrice: variant.sell_price,
            stockQty: availableStock,
            quantity: cappedQty,
          },
        ];

    const nextTotal = next.reduce((sum, it) => sum + it.quantity, 0);
    writeCartStorage(next);
    setCartPulse((n) => n + 1);

    if (!options.silent) {
      toast.success(`${product.name} (${variant.size_label}) masuk keranjang`, {
        id: `cart-add-${variant.id}`,
        description: `Total ${nextTotal} item siap di-checkout.`,
        action: {
          label: "Lihat Keranjang",
          onClick: () => setDrawerOpen(true),
        },
      });
    }
    return true;
  }

  function updateQuantity(variantId, nextQty, maxStockOverride) {
    const target = items.find((it) => it.variantId === variantId);
    if (!target) return;

    const maxStock =
      typeof maxStockOverride === "number"
        ? Math.max(0, maxStockOverride)
        : typeof target.stockQty === "number"
        ? Math.max(0, target.stockQty)
        : 99;

    if (nextQty > maxStock && maxStock > 0) {
      toast.warning(
        `Stok ${target.productName} (${target.sizeLabel}) hanya tersisa ${maxStock}.`,
        { id: `cart-limit-${variantId}` }
      );
      nextQty = maxStock;
    }

    const next =
      nextQty <= 0
        ? items.filter((it) => it.variantId !== variantId)
        : items.map((it) =>
            it.variantId === variantId
              ? {
                  ...it,
                  quantity: Math.min(99, nextQty),
                  stockQty:
                    typeof maxStockOverride === "number"
                      ? maxStockOverride
                      : it.stockQty,
                }
              : it
          );
    writeCartStorage(next);

    if (nextQty <= 0) {
      toast(`${target.productName} (${target.sizeLabel}) dihapus dari keranjang`, {
        id: `cart-remove-${variantId}`,
      });
    }
  }

  function clearCart(silent = false) {
    const hadItems = items.length > 0;
    writeCartStorage([]);
    if (!silent && hadItems) {
      toast("Keranjang belanja dikosongkan", { id: "cart-clear" });
    }
  }

  const totalCount = items.reduce((sum, it) => sum + it.quantity, 0);
  const subtotal = items.reduce(
    (sum, it) => sum + it.sellPrice * it.quantity,
    0
  );
  const pressProps = getPressProps(reduceMotion);

  return (
    <MotionConfig reducedMotion="user">
      <CartContext.Provider
        value={{
          items,
          hydrated: true,
          totalCount,
          subtotal,
          cartPulse,
          drawerOpen,
          setDrawerOpen,
          addItem,
          updateQuantity,
          clearCart,
        }}
      >
        {children}

        <AnimatePresence>
          {drawerOpen && (
            <div className="fixed inset-0 z-50 flex justify-end">
              <motion.div
                key="cart-backdrop"
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.2, ease: EASE.out }}
                className="fixed inset-0 bg-[#121110]/60 backdrop-blur-[1px]"
                onClick={() => setDrawerOpen(false)}
                aria-hidden="true"
              />
              <motion.aside
                key="cart-drawer"
                ref={drawerRef}
                role="dialog"
                aria-modal="true"
                aria-label="Keranjang Belanja CimoFood"
                initial={reduceMotion ? { opacity: 0 } : { x: "100%" }}
                animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { x: "100%" }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.28, ease: EASE.out }
                }
                className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-control bg-surface shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-subtle px-5 py-4">
                  <h2 className="font-display text-xl font-semibold text-ink tabular-nums">
                    Keranjang Belanja ({totalCount})
                  </h2>
                  <motion.button
                    type="button"
                    data-close-drawer
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Tutup keranjang"
                    {...pressProps}
                    className="min-h-11 min-w-11 rounded-md border border-control px-3 text-sm font-medium text-ink hover:bg-sand transition-colors"
                  >
                    Tutup
                  </motion.button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4">
                  {items.length === 0 ? (
                    <div className="rounded-xl border border-subtle bg-canvas p-6 text-center">
                      <p className="font-medium text-ink">
                        Keranjang masih kosong.
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        Pilih varian rasa dan ukuran Cimoring di katalog untuk
                        mulai memesan.
                      </p>
                      <Link
                        href="/katalog"
                        onClick={() => setDrawerOpen(false)}
                        className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-chili px-5 py-2.5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors"
                      >
                        Buka Katalog Cimoring
                      </Link>
                    </div>
                  ) : (
                    <AnimatedCartList
                      items={items}
                      reduceMotion={reduceMotion}
                      updateQuantity={updateQuantity}
                    />
                  )}
                </div>

                {items.length > 0 && (
                  <div className="space-y-3 border-t border-subtle bg-canvas px-5 py-4">
                    <div className="flex items-center justify-between text-sm text-muted">
                      <span>Subtotal Produk</span>
                      <span className="font-semibold text-ink">
                        <SlidingRupiah amount={subtotal} />
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm text-muted">
                      <span>Biaya Packing 4 Lapis</span>
                      <span className="font-semibold text-ink tabular-nums">
                        {formatRupiah(2000)}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted">
                      Stok diverifikasi real-time di halaman checkout. Pilih COD
                      area Purwokerto atau bayar QRIS untuk kirim via Shopee.
                    </p>
                    <div className="flex flex-col gap-2 pt-1">
                      <Link
                        href="/checkout"
                        onClick={() => setDrawerOpen(false)}
                        className="min-h-11 inline-flex w-full items-center justify-center rounded-full bg-chili px-5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors"
                      >
                        Lanjut ke Checkout
                      </Link>
                      <motion.button
                        type="button"
                        onClick={() => clearCart(false)}
                        {...pressProps}
                        className="min-h-11 w-full rounded-md border border-control bg-surface px-4 text-sm font-medium text-ink hover:bg-sand transition-colors"
                      >
                        Kosongkan Keranjang
                      </motion.button>
                    </div>
                  </div>
                )}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>
      </CartContext.Provider>
    </MotionConfig>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart harus dipanggil di dalam CartProvider.");
  return ctx;
}
