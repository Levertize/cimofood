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
  dismissNotification,
  formatRelativeTimeId,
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

function resolveNotificationCategory(notif) {
  const type = String(notif?.type || "").trim();
  if (
    [
      "welcome",
      "account",
      "unpaid",
      "verifying",
      "packing",
      "packing_proof",
      "shipping",
      "completed",
      "cancelled",
    ].includes(type)
  ) {
    return type;
  }

  const status = String(notif?.status || "").trim();
  if (status === "menunggu_pembayaran") return "unpaid";
  if (status === "verifikasi_bayar") return "verifying";
  if (status === "dikemas" || status === "dibayar") return "packing";
  if (status === "dikirim") return "shipping";
  if (status === "selesai") return "completed";
  if (status === "dibatalkan") return "cancelled";
  return "info";
}

function getNotificationHref(notif) {
  if (notif?.href) return notif.href;
  if (notif?.orderCode) {
    const params = new URLSearchParams();
    params.set("code", notif.orderCode);
    if (notif.customerWhatsapp) {
      params.set("wa", notif.customerWhatsapp);
    }
    return `/cek-pesanan?${params.toString()}`;
  }
  return "/cek-pesanan";
}

function NotificationCategoryIcon({ category }) {
  const baseIconProps = {
    width: 15,
    height: 15,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  if (category === "welcome") {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-subtle bg-sand text-ink">
        <svg {...baseIconProps}>
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      </span>
    );
  }

  if (category === "account") {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-subtle bg-sand text-forest">
        <svg {...baseIconProps}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <polyline points="16 11 18 13 22 9" />
        </svg>
      </span>
    );
  }

  if (category === "unpaid") {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-subtle bg-sand text-amber-ink">
        <svg {...baseIconProps}>
          <rect width="5" height="5" x="3" y="3" rx="1" />
          <rect width="5" height="5" x="16" y="3" rx="1" />
          <rect width="5" height="5" x="3" y="16" rx="1" />
          <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
          <path d="M21 21v.01" />
          <path d="M12 7v3a2 2 0 0 1-2 2H7" />
          <path d="M3 12h.01" />
          <path d="M12 3h.01" />
          <path d="M12 16v.01" />
          <path d="M16 12h1" />
          <path d="M21 12v.01" />
          <path d="M12 21v-1" />
        </svg>
      </span>
    );
  }

  if (category === "verifying") {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-subtle bg-sand text-ink">
        <svg {...baseIconProps}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      </span>
    );
  }

  if (category === "packing") {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] text-[var(--tint-forest-ink)]">
        <svg {...baseIconProps}>
          <path d="m7.5 4.27 9 5.15" />
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
          <path d="m3.3 7 8.7 5 8.7-5" />
          <path d="M12 22V12" />
        </svg>
      </span>
    );
  }

  if (category === "packing_proof") {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] text-[var(--tint-forest-ink)]">
        <svg {...baseIconProps}>
          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
          <circle cx="12" cy="13" r="3" />
        </svg>
      </span>
    );
  }

  if (category === "shipping") {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-white">
        <svg {...baseIconProps}>
          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
          <path d="M15 18H9" />
          <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
          <circle cx="17" cy="18" r="2" />
          <circle cx="7" cy="18" r="2" />
        </svg>
      </span>
    );
  }

  if (category === "completed") {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] text-[var(--tint-forest-ink)]">
        <svg {...baseIconProps}>
          <circle cx="12" cy="8" r="6" />
          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
          <path d="m9.5 8 1.7 1.7 3.3-3.4" />
        </svg>
      </span>
    );
  }

  if (category === "cancelled") {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--tint-chili-soft)] text-chili-hover">
        <svg {...baseIconProps}>
          <circle cx="12" cy="12" r="10" />
          <path d="m15 9-6 6" />
          <path d="m9 9 6 6" />
        </svg>
      </span>
    );
  }

  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-subtle bg-sand text-ink">
      <svg {...baseIconProps}>
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
    </span>
  );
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
    notifPulse = 0,
    syncingNotifications = false,
  } = useAuth();
  const { totalCount, cartPulse, setDrawerOpen } = useCart();
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);
  const activeUserId = !authLoading && user?.id ? user.id : null;
  const notifications = useOrderNotifications(activeUserId);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState("semua");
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
  const visibleNotifications =
    notifFilter === "belum_dibaca"
      ? notifications.filter((n) => !n.read)
      : notifications;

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

  function handleToggleNotif() {
    const nextOpen = !notifOpen;
    setNotifOpen(nextOpen);
    if (nextOpen) {
      setAccountOpen(false);
      if (user?.id) {
        refreshAccountOrders(user, {
          notifyOnChange: true,
          showToast: false,
        });
      }
    }
  }

  async function handleManualRefreshNotif() {
    if (!user?.id || syncingNotifications) return;
    const synced = await refreshAccountOrders(user, {
      notifyOnChange: true,
      showToast: true,
    });
    const newCount = synced?.notifications?.length || 0;
    if (newCount === 0) {
      toast.info("Semua status pesanan sudah terbaru");
    }
  }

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
              onClick={handleToggleNotif}
              aria-expanded={notifOpen}
              aria-label={`Notifikasi pesanan${
                badgeCount > 0 ? `, ${badgeCount} perlu perhatian` : ""
              }`}
              {...pressProps}
              className={`relative min-h-11 min-w-11 inline-flex items-center justify-center rounded-full text-muted hover:bg-sand/80 hover:text-ink transition-colors ${
                unreadNotifCount > 0 ? "ring-2 ring-chili/25" : ""
              }`}
            >
              <motion.svg
                key={`bell-icon-${notifPulse}`}
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{ transformOrigin: "50% 18%" }}
                initial={false}
                animate={
                  !reduceMotion && notifPulse > 0
                    ? { rotate: [0, -14, 14, -9, 7, 0] }
                    : undefined
                }
                transition={{ duration: 0.48, ease: EASE.out }}
              >
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </motion.svg>
              {badgeCount > 0 && (
                <motion.span
                  key={`notif-badge-${badgeCount}`}
                  initial={reduceMotion ? false : { scale: 0.65, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={SPRING.pop}
                  className="absolute right-1 top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-chili px-1 text-[10px] font-bold text-white tabular-nums"
                >
                  {badgeCount > 9 ? "9+" : badgeCount}
                </motion.span>
              )}
            </motion.button>

            <AnimatePresence>
              {notifOpen && (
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
                  role="region"
                  aria-label="Daftar notifikasi pesanan"
                  className="fixed left-3 right-3 top-[68px] z-50 rounded-2xl border border-control bg-surface p-4 shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-subtle pb-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <p className="text-sm font-bold text-ink">Notifikasi</p>
                      {activeUserId && unreadNotifCount > 0 && (
                        <span className="inline-flex items-center rounded-full bg-[var(--tint-forest-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--tint-forest-ink)] tabular-nums">
                          {unreadNotifCount} baru
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                      {activeUserId && (
                        <button
                          type="button"
                          onClick={handleManualRefreshNotif}
                          disabled={syncingNotifications}
                          aria-label="Periksa pembaruan pesanan"
                          title="Periksa update"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink disabled:opacity-60 transition-colors"
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                            className={
                              syncingNotifications && !reduceMotion
                                ? "animate-spin"
                                : ""
                            }
                          >
                            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                            <path d="M21 3v5h-5" />
                          </svg>
                        </button>
                      )}
                      {activeUserId && unreadNotifCount > 0 && (
                        <button
                          type="button"
                          onClick={() => markAllNotificationsRead(activeUserId)}
                          className="whitespace-nowrap text-[11px] font-semibold text-forest hover:underline"
                        >
                          Tandai dibaca
                        </button>
                      )}
                      {activeUserId && notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={() => clearOrderNotifications(activeUserId)}
                          className="whitespace-nowrap text-[11px] font-medium text-muted hover:text-chili-hover"
                        >
                          Bersihkan
                        </button>
                      )}
                    </div>
                  </div>

                  {activeUserId && notifications.length > 0 && (
                    <div
                      role="group"
                      aria-label="Filter notifikasi"
                      className="mt-2.5 flex items-center gap-1.5"
                    >
                      <button
                        type="button"
                        aria-pressed={notifFilter === "semua"}
                        onClick={() => setNotifFilter("semua")}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                          notifFilter === "semua"
                            ? "bg-ink text-canvas"
                            : "bg-sand/75 text-muted hover:bg-sand hover:text-ink"
                        }`}
                      >
                        Semua ({notifications.length})
                      </button>
                      <button
                        type="button"
                        aria-pressed={notifFilter === "belum_dibaca"}
                        onClick={() => setNotifFilter("belum_dibaca")}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                          notifFilter === "belum_dibaca"
                            ? "bg-ink text-canvas"
                            : "bg-sand/75 text-muted hover:bg-sand hover:text-ink"
                        }`}
                      >
                        Belum dibaca ({unreadNotifCount})
                      </button>
                    </div>
                  )}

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
                        {notifFilter === "semua" &&
                          unpaidOrders.map((item) => (
                            <Link
                              key={`unpaid-${item.orderCode}`}
                              href={`/cek-pesanan?code=${encodeURIComponent(
                                item.orderCode
                              )}&wa=${encodeURIComponent(
                                item.customerWhatsapp
                              )}`}
                              onClick={() => setNotifOpen(false)}
                              className="flex items-start gap-2.5 rounded-xl border border-amber-bg/50 bg-sand p-3 hover:border-ink transition-colors"
                            >
                              <NotificationCategoryIcon category="unpaid" />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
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
                              </div>
                            </Link>
                          ))}

                        {visibleNotifications.map((notif) => {
                          const category = resolveNotificationCategory(notif);
                          const targetHref = getNotificationHref(notif);
                          const relativeTime = notif.createdAt
                            ? formatRelativeTimeId(notif.createdAt)
                            : "";
                          return (
                            <div
                              key={notif.id}
                              className={`relative rounded-xl border transition-colors ${
                                notif.read
                                  ? "border-subtle bg-canvas hover:border-control"
                                  : "border-forest/45 bg-[var(--tint-forest-soft)] hover:border-forest"
                              }`}
                            >
                              <Link
                                href={targetHref}
                                onClick={() => {
                                  markNotificationRead(notif.id, activeUserId);
                                  setNotifOpen(false);
                                }}
                                className="flex items-start gap-2.5 p-3 pr-9"
                              >
                                <NotificationCategoryIcon category={category} />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start gap-1.5">
                                    <p className="text-xs font-bold leading-snug text-ink">
                                      {notif.title}
                                    </p>
                                    {!notif.read && (
                                      <span
                                        className="mt-1 h-2 w-2 shrink-0 rounded-full bg-forest"
                                        aria-label="Belum dibaca"
                                      />
                                    )}
                                  </div>
                                  {notif.message && (
                                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                                      {notif.message}
                                    </p>
                                  )}
                                  {relativeTime && (
                                    <p className="mt-1 text-[10px] font-medium text-muted tabular-nums">
                                      {relativeTime}
                                    </p>
                                  )}
                                </div>
                              </Link>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  dismissNotification(notif.id, activeUserId);
                                }}
                                aria-label={`Hapus notifikasi ${notif.title}`}
                                className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink transition-colors"
                              >
                                <svg
                                  width="12"
                                  height="12"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                >
                                  <path d="M18 6 6 18" />
                                  <path d="m6 6 12 12" />
                                </svg>
                              </button>
                            </div>
                          );
                        })}

                        {notifFilter === "belum_dibaca" &&
                          visibleNotifications.length === 0 && (
                            <p className="py-6 text-center text-xs text-muted">
                              Semua notifikasi sudah dibaca.
                            </p>
                          )}

                        {notifFilter === "semua" &&
                          unpaidOrders.length === 0 &&
                          visibleNotifications.length === 0 && (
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
