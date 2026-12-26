"use client";

import {
  createContext,
  useCallback,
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
import { useAuth } from "./AuthProvider";
import { SlidingRupiah } from "./motion/MotionPrimitives";

const LEGACY_STORAGE_KEY = "cimofood_cart_v1";
const STORAGE_KEY_PREFIX = "cimofood_cart_v2_";
const CART_EVENT = "cimofood-cart-change";
const CartContext = createContext(null);

function getServerCartSnapshot() {
  return "[]";
}

function writeCartStorage(storageKey, nextItems) {
  if (!storageKey) return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(nextItems));
    window.dispatchEvent(
      new CustomEvent(CART_EVENT, { detail: { key: storageKey } })
    );
  } catch {
    // Abaikan jika penyimpanan browser penuh atau diblokir
  }
}

function isValidCartItem(item) {
  if (!item || typeof item !== "object") return false;
  if (typeof item.variantId !== "string" || !item.variantId.trim()) {
    return false;
  }
  if (typeof item.productId !== "string" || !item.productId.trim()) {
    return false;
  }
  if (typeof item.productName !== "string" || !item.productName.trim()) {
    return false;
  }
  if (
    typeof item.quantity !== "number" ||
    !Number.isFinite(item.quantity) ||
    item.quantity <= 0
  ) {
    return false;
  }
  if (
    typeof item.sellPrice !== "number" ||
    !Number.isFinite(item.sellPrice) ||
    item.sellPrice < 0
  ) {
    return false;
  }
  return true;
}

function parseCartItems(rawCart) {
  try {
    const parsed = JSON.parse(rawCart);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidCartItem).map((item) => ({
      ...item,
      sizeLabel: typeof item.sizeLabel === "string" ? item.sizeLabel : "",
      quantity: Math.min(99, Math.max(1, Math.floor(item.quantity))),
    }));
  } catch {
    return [];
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
  const { user, loading: authLoading } = useAuth();
  const activeUserId = !authLoading && user?.id ? String(user.id) : null;
  const storageKey = activeUserId ? `${STORAGE_KEY_PREFIX}${activeUserId}` : null;
  const hydrated = !authLoading;

  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Abaikan jika penyimpanan browser diblokir
    }
  }, []);

  const subscribeCart = useCallback(
    (callback) => {
      if (!storageKey) return () => {};
      function handleStorage(event) {
        if (!event.key || event.key === storageKey) {
          callback();
        }
      }
      function handleCartEvent(event) {
        const changedKey = event?.detail?.key;
        if (!changedKey || changedKey === storageKey) {
          callback();
        }
      }
      window.addEventListener("storage", handleStorage);
      window.addEventListener(CART_EVENT, handleCartEvent);
      return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(CART_EVENT, handleCartEvent);
      };
    },
    [storageKey]
  );

  const getCartSnapshot = useCallback(() => {
    if (!storageKey) return "[]";
    try {
      return window.localStorage.getItem(storageKey) || "[]";
    } catch {
      return "[]";
    }
  }, [storageKey]);

  const rawCart = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    getServerCartSnapshot
  );

  const items = useMemo(
    () => (storageKey ? parseCartItems(rawCart) : []),
    [storageKey, rawCart]
  );

  const reduceMotion = useSafeReducedMotion();
  const [drawerOwnerId, setDrawerOwnerId] = useState(null);
  const effectiveDrawerOpen = Boolean(
    activeUserId && drawerOwnerId === activeUserId
  );

  const setDrawerOpen = useCallback(
    (next) => {
      setDrawerOwnerId((prevOwner) => {
        if (!activeUserId) {
          return null;
        }
        const wasOpen = prevOwner === activeUserId;
        const shouldOpen =
          typeof next === "function" ? Boolean(next(wasOpen)) : Boolean(next);
        return shouldOpen ? activeUserId : null;
      });
    },
    [activeUserId]
  );

  const [cartPulse, setCartPulse] = useState(0);
  const drawerRef = useRef(null);
  const lastFocusedRef = useRef(null);

  useEffect(() => {
    if (!effectiveDrawerOpen) return;
    lastFocusedRef.current = document.activeElement;
    const panel = drawerRef.current;
    const closeBtn = panel?.querySelector("button[data-close-drawer]");
    closeBtn?.focus();

    function onKeyDown(e) {
      if (e.key === "Escape") {
        setDrawerOwnerId(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (lastFocusedRef.current instanceof HTMLElement) {
        lastFocusedRef.current.focus();
      }
    };
  }, [effectiveDrawerOpen]);

  function addItem(product, variant, qty = 1, options = {}) {
    if (!storageKey) {
      return false;
    }

    const variantId = String(variant?.id || "").trim();
    const productId = String(product?.id || "").trim();
    const productName = String(product?.name || "").trim();
    const sellPrice = Number(variant?.sell_price);
    const parsedQty = Math.floor(Number(qty));

    if (
      !variantId ||
      !productId ||
      !productName ||
      !Number.isFinite(sellPrice) ||
      sellPrice < 0 ||
      !Number.isFinite(parsedQty) ||
      parsedQty <= 0
    ) {
      return false;
    }

    const availableStock = resolveVariantStock(variant);
    if (availableStock <= 0) {
      toast.error(`${productName} (${variant.size_label}) sedang habis.`);
      return false;
    }

    const existing = items.find((it) => it.variantId === variantId);
    const currentQty = existing ? existing.quantity : 0;

    if (currentQty >= availableStock) {
      if (options.allowExistingForBuyNow) {
        return true;
      }
      toast.warning(
        `Stok ${productName} (${variant.size_label}) hanya tersisa ${availableStock}.`,
        { id: `cart-limit-${variantId}` }
      );
      return false;
    }

    const cappedQty = Math.min(availableStock, 99, currentQty + parsedQty);
    const next = existing
      ? items.map((it) =>
          it.variantId === variantId
            ? {
                ...it,
                quantity: cappedQty,
                stockQty: availableStock,
                sellPrice,
              }
            : it
        )
      : [
          ...items,
          {
            variantId,
            productId,
            productName,
            imageUrl:
              product.image_url || "/placeholders/product-placeholder.svg",
            sizeLabel: String(variant.size_label || ""),
            weightGrams: variant.weight_grams,
            sellPrice,
            stockQty: availableStock,
            quantity: cappedQty,
          },
        ];

    const nextTotal = next.reduce((sum, it) => sum + it.quantity, 0);
    writeCartStorage(storageKey, next);
    setCartPulse((n) => n + 1);

    if (!options.silent) {
      toast.success(`${productName} (${variant.size_label}) masuk keranjang`, {
        id: `cart-add-${variantId}`,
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
    if (!storageKey) {
      return false;
    }

    const parsedNextQty = Math.floor(Number(nextQty));
    if (!Number.isFinite(parsedNextQty)) {
      return false;
    }

    const target = items.find((it) => it.variantId === variantId);
    if (!target) return false;

    const maxStock =
      typeof maxStockOverride === "number"
        ? Math.max(0, maxStockOverride)
        : typeof target.stockQty === "number"
        ? Math.max(0, target.stockQty)
        : 99;

    let finalQty = parsedNextQty;
    if (finalQty > maxStock && maxStock > 0) {
      toast.warning(
        `Stok ${target.productName} (${target.sizeLabel}) hanya tersisa ${maxStock}.`,
        { id: `cart-limit-${variantId}` }
      );
      finalQty = maxStock;
    }

    const next =
      finalQty <= 0
        ? items.filter((it) => it.variantId !== variantId)
        : items.map((it) =>
            it.variantId === variantId
              ? {
                  ...it,
                  quantity: Math.min(99, finalQty),
                  stockQty:
                    typeof maxStockOverride === "number"
                      ? maxStockOverride
                      : it.stockQty,
                }
              : it
          );
    writeCartStorage(storageKey, next);

    if (finalQty <= 0) {
      toast(`${target.productName} (${target.sizeLabel}) dihapus dari keranjang`, {
        id: `cart-remove-${variantId}`,
      });
    }
    return true;
  }

  function removeItem(variantId) {
    if (!storageKey) {
      return false;
    }

    const target = items.find((it) => it.variantId === variantId);
    if (!target) return false;

    const next = items.filter((it) => it.variantId !== variantId);
    writeCartStorage(storageKey, next);
    toast(`${target.productName} (${target.sizeLabel}) dihapus dari keranjang`, {
      id: `cart-remove-${variantId}`,
    });
    return true;
  }

  function clearCart(silent = false) {
    if (!storageKey) {
      return false;
    }

    const hadItems = items.length > 0;
    writeCartStorage(storageKey, []);
    if (!silent && hadItems) {
      toast("Keranjang belanja dikosongkan", { id: "cart-clear" });
    }
    return true;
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
          hydrated,
          totalCount,
          subtotal,
          cartPulse,
          drawerOpen: effectiveDrawerOpen,
          setDrawerOpen,
          addItem,
          updateQuantity,
          removeItem,
          clearCart,
        }}
      >
        {children}

        <AnimatePresence>
          {effectiveDrawerOpen && (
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
