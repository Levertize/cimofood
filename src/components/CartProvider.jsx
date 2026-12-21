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
import { WhatsAppOrderModal } from "./WhatsAppOrderModal";

const STORAGE_KEY = "cimofood_cart_v1";
const CART_EVENT = "cimofood-cart-change";
const CartContext = createContext(null);

function subscribeCart(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(CART_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("CART_EVENT", callback);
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

function AnimatedCartList({
  items,
  reduceMotion,
  updateQuantity,
}) {
  const [listRef] = useAutoAnimate({
    duration: 220,
    easing: "ease-out",
  });
  const pressProps = getPressProps(reduceMotion);

  return (
    <ul ref={listRef} className="space-y-3">
      {items.map((item) => (
        <li
          key={item.variantId}
          className="flex items-center justify-between gap-3 rounded-xl border border-subtle bg-canvas p-4"
        >
          <div className="min-w-0">
            <p className="font-semibold text-ink">{item.productName}</p>
            <p className="text-sm text-muted">
              {item.sizeLabel} ({formatRupiah(item.sellPrice)})
            </p>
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
              onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
              aria-label={`Tambah jumlah ${item.productName}`}
              {...pressProps}
              className="min-h-11 min-w-11 rounded-md border border-control bg-surface font-semibold text-ink hover:bg-sand transition-colors"
            >
              +
            </motion.button>
          </div>
        </li>
      ))}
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
  const [waModalItems, setWaModalItems] = useState(null);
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

  function addItem(product, variant, qty = 1) {
    const existing = items.find((it) => it.variantId === variant.id);
    const next = existing
      ? items.map((it) =>
          it.variantId === variant.id
            ? { ...it, quantity: Math.min(99, it.quantity + qty) }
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
            quantity: qty,
          },
        ];

    const nextTotal = next.reduce((sum, it) => sum + it.quantity, 0);
    writeCartStorage(next);
    setCartPulse((n) => n + 1);

    toast.success(`${product.name} (${variant.size_label}) masuk keranjang`, {
      id: `cart-add-${variant.id}`,
      description: `Total ${nextTotal} item siap dipesan.`,
      action: {
        label: "Lihat Keranjang",
        onClick: () => setDrawerOpen(true),
      },
    });
  }

  function updateQuantity(variantId, nextQty) {
    const target = items.find((it) => it.variantId === variantId);
    const next =
      nextQty <= 0
        ? items.filter((it) => it.variantId !== variantId)
        : items.map((it) =>
            it.variantId === variantId
              ? { ...it, quantity: Math.min(99, nextQty) }
              : it
          );
    writeCartStorage(next);

    if (nextQty <= 0 && target) {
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
                      COD untuk area Purwokerto &amp; sekitarnya, atau bayar via
                      QRIS lalu kami belikan lewat Shopee untuk luar kota.
                    </p>
                    <div className="flex flex-col gap-2 pt-1">
                      <motion.button
                        type="button"
                        onClick={() => {
                          setWaModalItems(items);
                          setDrawerOpen(false);
                        }}
                        {...pressProps}
                        className="min-h-11 w-full rounded-full bg-chili px-5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors"
                      >
                        Beli Produk via WhatsApp
                      </motion.button>
                      <div className="flex gap-2">
                        <motion.button
                          type="button"
                          onClick={() => clearCart(false)}
                          {...pressProps}
                          className="min-h-11 rounded-md border border-control bg-surface px-4 text-sm font-medium text-ink hover:bg-sand transition-colors"
                        >
                          Kosongkan
                        </motion.button>
                        <Link
                          href="/checkout"
                          onClick={() => setDrawerOpen(false)}
                          className="min-h-11 flex-1 inline-flex items-center justify-center rounded-md border border-control bg-surface px-4 text-sm font-semibold text-ink hover:bg-sand transition-colors"
                        >
                          Halaman Checkout
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        <WhatsAppOrderModal
          open={Boolean(waModalItems)}
          onClose={() => setWaModalItems(null)}
          initialItems={waModalItems || []}
          packingFee={2000}
          onOrderCreated={() => clearCart(true)}
        />
      </CartContext.Provider>
    </MotionConfig>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart harus dipanggil di dalam CartProvider.");
  return ctx;
}
