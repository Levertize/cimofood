"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { ORDER_STATUS_META, isUnpaidOrderStatus } from "@/lib/constants";
import {
  EASE,
  SPRING,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import {
  clearOrderNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  useOrderNotifications,
} from "@/lib/recent-orders";
import { OrderCountdown } from "./OrderCountdown";
import { useAuth } from "./AuthProvider";
import { useCart } from "./CartProvider";
import { ThemeToggle } from "./ThemeToggle";

function getUserInitials(user) {
  const base = String(user?.fullName || user?.email || "CF").trim();
  const parts = base.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return base.slice(0, 2).toUpperCase();
}

function getFirstName(user) {
  const name = String(user?.fullName || "").trim();
  if (name) return name.split(/\s+/)[0];
  const email = String(user?.email || "").trim();
  return email ? email.split("@")[0] : "Akun";
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    loading: authLoading,
    accountOrderSummaries,
    refreshAccountOrders,
    logout,
  } = useAuth();
  const { totalCount, cartPulse, setDrawerOpen } = useCart();
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);
  const activeUserId = !authLoading && user?.id ? user.id : null;
  const notifications = useOrderNotifications(activeUserId);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const notifWrapRef = useRef(null);
  const accountWrapRef = useRef(null);

  const trackedOrders = !authLoading && user ? accountOrderSummaries : [];
  const navItems = [
    { href: "/", label: "Beranda" },
    { href: "/katalog", label: "Katalog" },
    { href: "/cek-pesanan", label: user ? "Pesanan Saya" : "Cek Pesanan" },
  ];

  const activeOrders = trackedOrders.filter(
    (item) => !["selesai", "dibatalkan"].includes(item.status)
  );
  const unpaidOrders = activeOrders.filter(
    (item) =>
      isUnpaidOrderStatus(item.status) && item.paymentMethod !== "cod_tunai"
  );

  const primaryActive =
    unpaidOrders[0] ||
    activeOrders.find((item) => item.status === "dikirim") ||
    activeOrders.find((item) => item.status === "dikemas") ||
    activeOrders.find((item) => item.status === "verifikasi_bayar") ||
    activeOrders[0] ||
    null;

  const primaryMeta = primaryActive
    ? ORDER_STATUS_META[primaryActive.status] || {
        shortLabel: primaryActive.status,
        tone: "amber",
      }
    : null;

  const unreadNotifCount = notifications.filter((n) => !n.read).length;
  const badgeCount = unreadNotifCount + unpaidOrders.length;

  useEffect(() => {
    if (!notifOpen && !accountOpen) return undefined;
    function handleOutsideClick(e) {
      if (
        notifOpen &&
        notifWrapRef.current &&
        !notifWrapRef.current.contains(e.target)
      ) {
        setNotifOpen(false);
      }
      if (
        accountOpen &&
        accountWrapRef.current &&
        !accountWrapRef.current.contains(e.target)
      ) {
        setAccountOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [notifOpen, accountOpen]);

  // Periodically sync active buyer orders so status transitions trigger instant alerts.
  useEffect(() => {
    if (!user?.id) return undefined;
    let cancelled = false;

    async function runSync() {
      if (cancelled || document.visibilityState === "hidden") return;
      const synced = await refreshAccountOrders(user, {
        notifyOnChange: true,
      });
      const newNotifs = synced.notifications || [];

      if (cancelled || !newNotifs.length) return;
      for (const notif of newNotifs) {
        toast.info(notif.title, {
          description: notif.message,
          action: {
            label: "Lihat",
            onClick: () =>
              router.push(
                `/cek-pesanan?code=${encodeURIComponent(
                  notif.orderCode
                )}&wa=${encodeURIComponent(notif.customerWhatsapp)}`
              ),
          },
        });
      }
    }

    const initialTimer = window.setTimeout(runSync, 900);
    const interval = window.setInterval(runSync, 25000);
    const onVisible = () => {
      if (document.visibilityState === "visible") runSync();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [user, refreshAccountOrders, router]);

  async function handleHeaderLogout() {
    setAccountOpen(false);
    setMobileMenuOpen(false);
    await logout();
    router.refresh();
  }

  function handleOpenCart() {
    if (authLoading) return;
    setNotifOpen(false);
    setAccountOpen(false);
    if (!user) {
      toast.info("Masuk terlebih dahulu untuk membuka keranjang.");
      if (pathname !== "/masuk" && pathname !== "/daftar") {
        const nextTarget =
          !pathname || pathname === "/" ? "/katalog" : pathname;
        router.push(`/masuk?next=${encodeURIComponent(nextTarget)}`);
      }
      return;
    }
    setDrawerOpen(true);
  }

  function getBannerCtaText(status) {
    if (isUnpaidOrderStatus(status)) return "Bayar QRIS & Kirim Bukti";
    if (status === "verifikasi_bayar") return "Lihat Status Verifikasi";
    if (status === "dikemas" || status === "dibayar") {
      return "Pantau Pengemasan";
    }
    if (status === "dikirim") return "Lihat Foto Packing & Terima";
    return "Lihat Status & Detail";
  }

  return (
    <header className="sticky top-0 z-40 border-b border-subtle bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] md:items-center md:gap-4">
        <Link
          href="/"
          className="inline-flex min-h-11 shrink-0 items-center justify-self-start font-display text-xl font-bold tracking-tight text-ink sm:text-2xl"
        >
          CimoFood
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center justify-center gap-7 justify-self-center"
        >
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative min-h-11 inline-flex items-center gap-1.5 px-1 text-sm font-semibold transition-colors ${
                  active
                    ? "text-ink"
                    : "text-muted hover:text-ink"
                }`}
              >
                <span
                  className={`py-1 border-b-2 transition-colors ${
                    active ? "border-chili" : "border-transparent"
                  }`}
                >
                  {item.label}
                </span>
                {item.href === "/cek-pesanan" && activeOrders.length > 0 && (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-forest px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                    {activeOrders.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center justify-end justify-self-end gap-1 sm:gap-2">
          <div ref={notifWrapRef} className="relative">
            <motion.button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-expanded={notifOpen}
              aria-label={`Notifikasi pesanan${
                badgeCount > 0 ? `, ${badgeCount} perlu perhatian` : ""
              }`}
              {...pressProps}
              className="relative min-h-11 min-w-11 inline-flex items-center justify-center rounded-full text-muted hover:bg-sand/80 hover:text-ink transition-colors"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
              {badgeCount > 0 && (
                <span className="absolute right-1 top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-chili px-1 text-[10px] font-bold text-white tabular-nums">
                  {badgeCount > 9 ? "9+" : badgeCount}
                </span>
              )}
            </motion.button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={
                    reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }
                  }
                  transition={{ duration: reduceMotion ? 0 : 0.16, ease: EASE.out }}
                  role="region"
                  aria-label="Daftar notifikasi pesanan"
                  className="fixed left-3 right-3 top-[68px] z-50 rounded-2xl border border-control bg-surface p-4 shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-subtle pb-2.5">
                    <p className="text-sm font-bold text-ink">
                      Notifikasi Pesanan
                    </p>
                    <div className="flex items-center gap-2">
                      {activeUserId && unreadNotifCount > 0 && (
                        <button
                          type="button"
                          onClick={() => markAllNotificationsRead(activeUserId)}
                          className="text-[11px] font-semibold text-forest hover:underline"
                        >
                          Tandai dibaca
                        </button>
                      )}
                      {activeUserId && notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={() => clearOrderNotifications(activeUserId)}
                          className="text-[11px] font-medium text-muted hover:text-chili-hover"
                        >
                          Bersihkan
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-0.5">
                    {authLoading ? (
                      <p className="py-5 text-center text-xs text-muted">
                        Memuat notifikasi pesanan...
                      </p>
                    ) : !user ? (
                      <div className="space-y-3 py-4 text-center">
                        <p className="text-xs leading-relaxed text-muted">
                          Masuk ke akun untuk melihat notifikasi status bayar,
                          pengemasan 4 lapis, dan pengiriman.
                        </p>
                        <Link
                          href="/masuk?next=/cek-pesanan"
                          onClick={() => setNotifOpen(false)}
                          className="min-h-10 inline-flex items-center justify-center rounded-full bg-chili px-4 text-xs font-semibold text-white hover:bg-chili-hover transition-colors"
                        >
                          Masuk Akun
                        </Link>
                      </div>
                    ) : (
                      <>
                        {unpaidOrders.map((item) => (
                          <Link
                            key={`unpaid-${item.orderCode}`}
                            href={`/cek-pesanan?code=${encodeURIComponent(
                              item.orderCode
                            )}&wa=${encodeURIComponent(item.customerWhatsapp)}`}
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-xl border border-amber-bg/50 bg-sand p-3 hover:border-ink transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-ink tabular-nums">
                                Belum Bayar: {item.orderCode}
                              </span>
                              <OrderCountdown
                                expiresAt={item.paymentExpiresAt}
                                createdAt={item.createdAt}
                                compact
                              />
                            </div>
                            <p className="mt-1 text-[11px] leading-relaxed text-muted">
                              Segera scan QRIS TOKO ANDREAS dan unggah bukti
                              bayar sebelum waktu 24 jam berakhir.
                            </p>
                          </Link>
                        ))}

                        {notifications.map((notif) => (
                          <Link
                            key={notif.id}
                            href={`/cek-pesanan?code=${encodeURIComponent(
                              notif.orderCode
                            )}&wa=${encodeURIComponent(notif.customerWhatsapp)}`}
                            onClick={() => {
                              markNotificationRead(notif.id, activeUserId);
                              setNotifOpen(false);
                            }}
                            className={`block rounded-xl border p-3 transition-colors ${
                              notif.read
                                ? "border-subtle bg-canvas hover:border-control"
                                : "border-forest/45 bg-[var(--tint-forest-soft)] hover:border-forest"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold text-ink">
                                {notif.title}
                              </p>
                              {!notif.read && (
                                <span
                                  className="mt-1 h-2 w-2 shrink-0 rounded-full bg-forest"
                                  aria-label="Belum dibaca"
                                />
                              )}
                            </div>
                            <p className="mt-1 text-[11px] leading-relaxed text-muted">
                              {notif.message}
                            </p>
                          </Link>
                        ))}

                        {unpaidOrders.length === 0 &&
                          notifications.length === 0 && (
                            <p className="py-5 text-center text-xs text-muted">
                              Belum ada notifikasi pesanan baru. Update status
                              bayar, pengemasan 4 lapis, dan pengiriman akan
                              muncul otomatis di sini.
                            </p>
                          )}
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <ThemeToggle />

          <div ref={accountWrapRef} className="relative hidden sm:block">
            {authLoading ? (
              <Link
                href="/masuk"
                className="min-h-11 inline-flex items-center rounded-full px-2.5 text-sm font-semibold text-muted hover:text-ink transition-colors"
              >
                Masuk
              </Link>
            ) : user ? (
              <>
                <motion.button
                  type="button"
                  onClick={() => {
                    setAccountOpen((prev) => !prev);
                    setNotifOpen(false);
                  }}
                  aria-expanded={accountOpen}
                  aria-label={`Menu akun ${user.fullName || user.email}`}
                  {...pressProps}
                  className="min-h-11 inline-flex items-center gap-2 rounded-full pl-1.5 pr-2.5 text-sm font-semibold text-ink hover:bg-sand/80 transition-colors"
                >
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-forest text-[11px] font-bold text-white">
                    {getUserInitials(user)}
                  </span>
                  <span className="max-w-24 truncate">
                    {getFirstName(user)}
                  </span>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                    className={`text-muted transition-transform ${
                      accountOpen ? "rotate-180" : ""
                    }`}
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </motion.button>

                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      initial={
                        reduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: 6, scale: 0.98 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={
                        reduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: 4, scale: 0.98 }
                      }
                      transition={{
                        duration: reduceMotion ? 0 : 0.16,
                        ease: EASE.out,
                      }}
                      role="menu"
                      aria-label="Menu akun pembeli"
                      className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-control bg-surface p-2 shadow-xl"
                    >
                      <div className="border-b border-subtle px-3 py-2.5">
                        <p className="truncate text-sm font-bold text-ink">
                          {user.fullName || "Akun Pembeli"}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {user.email}
                        </p>
                      </div>
                      <div className="mt-1.5 space-y-1">
                        <Link
                          href="/akun"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="min-h-10 flex items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-sand transition-colors"
                        >
                          Profil &amp; Alamat
                        </Link>
                        <Link
                          href="/cek-pesanan"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="min-h-10 flex items-center justify-between rounded-xl px-3 text-sm font-medium text-ink hover:bg-sand transition-colors"
                        >
                          <span>Pesanan Saya</span>
                          {activeOrders.length > 0 && (
                            <span className="rounded-full bg-forest px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                              {activeOrders.length}
                            </span>
                          )}
                        </Link>
                        {user.isAdmin && (
                          <Link
                            href="/admin"
                            role="menuitem"
                            onClick={() => setAccountOpen(false)}
                            className="min-h-10 flex items-center rounded-xl px-3 text-sm font-semibold text-forest hover:bg-sand transition-colors"
                          >
                            Dasbor Admin
                          </Link>
                        )}
                      </div>
                      <div className="mt-1.5 border-t border-subtle pt-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleHeaderLogout}
                          className="min-h-10 w-full rounded-xl px-3 text-left text-sm font-semibold text-chili-hover hover:bg-sand transition-colors"
                        >
                          Keluar
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            ) : (
              <Link
                href="/masuk"
                className="min-h-11 inline-flex items-center rounded-full px-2.5 text-sm font-semibold text-muted hover:bg-sand/80 hover:text-ink transition-colors"
              >
                Masuk
              </Link>
            )}
          </div>

          <motion.button
            type="button"
            onClick={handleOpenCart}
            aria-label={
              !authLoading && user
                ? `Buka keranjang belanja, ${totalCount} item`
                : "Masuk untuk membuka keranjang"
            }
            {...pressProps}
            className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 rounded-full border border-subtle bg-surface px-2.5 text-xs font-semibold text-ink hover:border-control hover:bg-sand transition-colors sm:gap-2 sm:px-4 sm:text-sm"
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
            <span className="hidden sm:inline">Keranjang</span>
            {!authLoading && user && (
              <motion.span
                key={`cart-badge-${totalCount}`}
                initial={reduceMotion ? false : { scale: 0.72 }}
                animate={{ scale: 1 }}
                transition={SPRING.pop}
                className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-bold tabular-nums sm:min-w-6 ${
                  totalCount > 0
                    ? "bg-chili text-white"
                    : "bg-sand text-ink"
                }`}
              >
                {totalCount}
              </motion.span>
            )}
          </motion.button>

          <motion.button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
            {...pressProps}
            className="md:hidden min-h-11 inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-3 text-xs font-semibold text-ink hover:border-control hover:bg-sand transition-colors sm:text-sm"
          >
            {user && (
              <span
                className="h-2 w-2 rounded-full bg-forest"
                aria-hidden="true"
              />
            )}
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
            <div className="space-y-3 px-4 py-3">
              <div className="rounded-xl border border-subtle bg-canvas p-3">
                {authLoading ? (
                  <div
                    aria-hidden="true"
                    className="h-9 w-full rounded-lg bg-sand/70"
                  />
                ) : user ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">
                        {getUserInitials(user)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink">
                          {user.fullName || "Akun Pembeli"}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href="/akun"
                        onClick={() => setMobileMenuOpen(false)}
                        className="min-h-9 inline-flex items-center rounded-full border border-control bg-surface px-3.5 text-xs font-semibold text-ink"
                      >
                        Profil &amp; Alamat
                      </Link>
                      {user.isAdmin && (
                        <Link
                          href="/admin"
                          onClick={() => setMobileMenuOpen(false)}
                          className="min-h-9 inline-flex items-center rounded-full bg-ink px-3.5 text-xs font-semibold text-canvas"
                        >
                          Dasbor Admin
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleHeaderLogout}
                        className="min-h-9 inline-flex items-center rounded-full border border-control bg-surface px-3.5 text-xs font-semibold text-chili-hover"
                      >
                        Keluar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-muted">
                      Masuk untuk membuka keranjang &amp; memesan.
                    </p>
                    <div className="flex items-center gap-2">
                      <Link
                        href="/masuk"
                        onClick={() => setMobileMenuOpen(false)}
                        className="min-h-9 inline-flex items-center rounded-full bg-chili px-4 text-xs font-semibold text-white"
                      >
                        Masuk
                      </Link>
                      <Link
                        href="/daftar"
                        onClick={() => setMobileMenuOpen(false)}
                        className="min-h-9 inline-flex items-center rounded-full border border-control bg-surface px-3.5 text-xs font-semibold text-ink"
                      >
                        Daftar
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <ul className="flex flex-col gap-1.5">
                {navItems.map((item) => {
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
                        {item.href === "/cek-pesanan" &&
                          activeOrders.length > 0 && (
                            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-forest px-2 py-0.5 text-xs font-bold text-white tabular-nums">
                              {activeOrders.length}
                            </span>
                          )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {primaryActive && primaryMeta && (
        <div className="border-t border-subtle bg-sand/95">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs sm:px-6">
            <div className="flex flex-wrap items-center gap-2 text-ink">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  primaryMeta.tone === "green" ||
                  primaryMeta.tone === "forest-soft"
                    ? "bg-forest"
                    : primaryMeta.tone === "red"
                    ? "bg-chili"
                    : primaryMeta.tone === "ink"
                    ? "bg-ink"
                    : "bg-amber-bg"
                }`}
                aria-hidden="true"
              />
              <span className="font-semibold tabular-nums">
                {primaryActive.orderCode}
              </span>
              <span className="rounded-full border border-subtle bg-surface px-2.5 py-0.5 font-semibold">
                {primaryMeta.shortLabel}
              </span>
              {isUnpaidOrderStatus(primaryActive.status) &&
                primaryActive.paymentMethod !== "cod_tunai" && (
                  <OrderCountdown
                    expiresAt={primaryActive.paymentExpiresAt}
                    createdAt={primaryActive.createdAt}
                    compact
                  />
                )}
              {activeOrders.length > 1 && (
                <span className="text-muted">
                  (+{activeOrders.length - 1} lainnya)
                </span>
              )}
            </div>

            <Link
              href={`/cek-pesanan?code=${encodeURIComponent(
                primaryActive.orderCode
              )}&wa=${encodeURIComponent(primaryActive.customerWhatsapp)}`}
              className="font-semibold text-forest underline-offset-2 hover:underline"
            >
              {getBannerCtaText(primaryActive.status)}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
