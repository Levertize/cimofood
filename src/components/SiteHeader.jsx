"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ORDER_STATUS_META } from "@/lib/constants";
import {
  EASE,
  SPRING,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import {
  syncRecentOrderStatuses,
  useRecentOrders,
} from "@/lib/recent-orders";
import { useCart } from "./CartProvider";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/katalog", label: "Katalog" },
  { href: "/cek-pesanan", label: "Cek Pesanan" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { totalCount, cartPulse, setDrawerOpen } = useCart();
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);
  const recentOrders = useRecentOrders();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const syncedOnceRef = useRef(false);

  const activeOrders = recentOrders.filter(
    (item) => !["selesai", "dibatalkan"].includes(item.status)
  );
  const primaryActive = activeOrders[0] || null;
  const primaryMeta = primaryActive
    ? ORDER_STATUS_META[primaryActive.status] || {
        shortLabel: primaryActive.status,
        tone: "amber",
      }
    : null;

  useEffect(() => {
    if (syncedOnceRef.current || activeOrders.length === 0) return;
    syncedOnceRef.current = true;
    syncRecentOrderStatuses(activeOrders);
  }, [activeOrders]);

  return (
    <header className="sticky top-0 z-40 border-b border-subtle bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-1.5 px-3 py-3 sm:gap-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-11 shrink-0 items-center font-display text-lg font-bold tracking-tight text-ink sm:text-2xl"
        >
          CimoFood
        </Link>

        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-2">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`min-h-11 inline-flex items-center gap-1.5 rounded-md px-3.5 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-sand text-ink underline decoration-2 underline-offset-4"
                    : "text-muted hover:bg-sand hover:text-ink"
                }`}
              >
                <span>{item.label}</span>
                {item.href === "/cek-pesanan" && activeOrders.length > 0 && (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-forest px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                    {activeOrders.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle />

          <motion.button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label={`Buka keranjang belanja, ${totalCount} item`}
            {...pressProps}
            className="min-h-11 inline-flex items-center gap-1 rounded-full border border-control bg-surface px-2.5 text-xs font-semibold text-ink hover:bg-sand transition-colors sm:gap-2 sm:px-4 sm:text-sm"
          >
            <motion.svg
              key={`cart-icon-${cartPulse}`}
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
              initial={false}
              animate={
                !reduceMotion && cartPulse > 0
                  ? { rotate: [0, -14, 10, 0] }
                  : undefined
              }
              transition={{ duration: 0.36, ease: EASE.out }}
            >
              <path d="M6 6h15l-1.5 9h-12z" />
              <circle cx="9" cy="20" r="1.5" />
              <circle cx="18" cy="20" r="1.5" />
              <path d="M6 6L5 3H2" />
            </motion.svg>
            <span>Keranjang</span>
            <motion.span
              key={`cart-badge-${totalCount}`}
              initial={reduceMotion ? false : { scale: 0.72 }}
              animate={{ scale: 1 }}
              transition={SPRING.pop}
              className="inline-flex min-w-5 items-center justify-center rounded-full bg-chili px-1.5 py-0.5 text-xs font-bold text-white tabular-nums sm:min-w-6"
            >
              {totalCount}
            </motion.span>
          </motion.button>

          <motion.button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
            {...pressProps}
            className="md:hidden min-h-11 inline-flex items-center gap-1 rounded-md border border-control bg-surface px-2.5 text-xs font-semibold text-ink hover:bg-sand transition-colors sm:text-sm"
          >
            <span>{mobileMenuOpen ? "Tutup" : "Menu"}</span>
          </motion.button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {mobileMenuOpen && (
          <motion.nav
            key="mobile-nav"
            id="mobile-nav-panel"
            aria-label="Navigasi mobile"
            initial={
              reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }
            }
            animate={
              reduceMotion ? { opacity: 1 } : { opacity: 1, height: "auto" }
            }
            exit={
              reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }
            }
            transition={{ duration: reduceMotion ? 0 : 0.22, ease: EASE.out }}
            className="overflow-hidden border-t border-subtle bg-surface md:hidden"
          >
            <ul className="flex flex-col gap-1.5 px-4 py-3">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`min-h-11 flex items-center justify-between rounded-md px-3 text-base font-semibold ${
                        active ? "bg-sand text-ink" : "text-muted hover:bg-sand"
                      }`}
                    >
                      <span>{item.label}</span>
                      {item.href === "/cek-pesanan" && activeOrders.length > 0 && (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-forest px-2 py-0.5 text-xs font-bold text-white tabular-nums">
                          {activeOrders.length}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>

      {primaryActive && primaryMeta && (
        <div className="border-t border-subtle bg-sand/90">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs sm:px-6">
            <div className="flex flex-wrap items-center gap-2 text-ink">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  primaryMeta.tone === "green"
                    ? "bg-forest"
                    : primaryMeta.tone === "red"
                    ? "bg-chili"
                    : "bg-amber-bg"
                }`}
                aria-hidden="true"
              />
              <span className="font-semibold tabular-nums">
                Pesanan {primaryActive.orderCode}:
              </span>
              <span className="rounded-full border border-subtle bg-surface px-2.5 py-0.5 font-semibold">
                {primaryMeta.shortLabel}
              </span>
              {activeOrders.length > 1 && (
                <span className="text-muted">
                  (+{activeOrders.length - 1} pesanan lain)
                </span>
              )}
            </div>

            <Link
              href={`/cek-pesanan?code=${encodeURIComponent(
                primaryActive.orderCode
              )}&wa=${encodeURIComponent(primaryActive.customerWhatsapp)}`}
              className="font-semibold text-forest underline-offset-2 hover:underline"
            >
              {primaryActive.status === "menunggu_konfirmasi"
                ? "Lihat QRIS & Status"
                : primaryActive.status === "dikirim"
                ? "Konfirmasi Diterima"
                : "Lihat Status & Detail"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
