"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { toast } from "sonner";
import {
  DEFAULT_QRIS_IMAGE_URL,
  ORDER_STATUS_META,
  isUnpaidOrderStatus,
} from "@/lib/constants";
import {
  formatRupiah,
  getCourierLabel,
  getPaymentMethodLabel,
} from "@/lib/pricing";
import {
  TRANSITION,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import {
  removeRecentOrder,
  syncRecentOrderStatuses,
  toOrderSummaryItem,
  upsertRecentOrder,
  useRecentOrders,
} from "@/lib/recent-orders";
import { useAuth } from "./AuthProvider";
import { OrderCountdown } from "./OrderCountdown";
import { OrderProgressTracker } from "./motion/OrderProgressTracker";
import { SlidingRupiah } from "./motion/MotionPrimitives";

const RECENT_FILTER_TABS = [
  { id: "semua", label: "Semua" },
  { id: "belum_bayar", label: "Belum Bayar" },
  { id: "verifikasi", label: "Verifikasi" },
  { id: "dikemas", label: "Dikemas" },
  { id: "dikirim", label: "Dikirim" },
  { id: "riwayat", label: "Selesai / Batal" },
];

function getToneBadgeClass(tone) {
  if (tone === "green") return "bg-forest text-white";
  if (tone === "forest-soft") {
    return "border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] text-[var(--tint-forest-ink)]";
  }
  if (tone === "ink") return "bg-ink text-canvas";
  if (tone === "red") return "bg-chili text-white";
  return "bg-amber-bg text-white";
}

function matchesRecentFilter(item, filterId) {
  if (filterId === "semua") return true;
  if (filterId === "belum_bayar") return isUnpaidOrderStatus(item.status);
  if (filterId === "verifikasi") return item.status === "verifikasi_bayar";
  if (filterId === "dikemas") {
    return item.status === "dikemas" || item.status === "dibayar";
  }
  if (filterId === "dikirim") return item.status === "dikirim";
  if (filterId === "riwayat") {
    return item.status === "selesai" || item.status === "dibatalkan";
  }
  return true;
}

export function TrackOrderView({
  initialUser = null,
  initialAccountOrders = [],
  initialPaymentInfo = null,
  initialCode = "",
  initialWa = "",
  initialResult = null,
  initialError = "",
}) {
  const { user, accountOrders: liveAccountOrders, refreshAccountOrders } =
    useAuth();
  const activeUser = user || initialUser;
  const effectiveAccountOrders =
    user && liveAccountOrders.length > 0
      ? liveAccountOrders
      : initialAccountOrders;
  const localRecentOrders = useRecentOrders();
  const recentOrders = useMemo(() => {
    if (activeUser) {
      return effectiveAccountOrders.map(toOrderSummaryItem).filter(Boolean);
    }
    return localRecentOrders;
  }, [activeUser, effectiveAccountOrders, localRecentOrders]);
  const accountOrderByCode = useMemo(() => {
    const map = new Map();
    for (const ord of effectiveAccountOrders) {
      if (ord?.order_code) {
        map.set(String(ord.order_code).trim().toUpperCase(), ord);
      }
    }
    return map;
  }, [effectiveAccountOrders]);
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);
  const [recentGridRef] = useAutoAnimate({
    duration: 220,
    easing: "ease-out",
  });

  const [recentTab, setRecentTab] = useState("semua");
  const [code, setCode] = useState(initialCode);
  const [wa, setWa] = useState(initialWa);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [result, setResult] = useState(initialResult);

  const [proofFile, setProofFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [uploadErr, setUploadErr] = useState("");

  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [confirmingReceipt, setConfirmingReceipt] = useState(false);
  const [receiptMsg, setReceiptMsg] = useState("");
  const [receiptErr, setReceiptErr] = useState("");
  const [copiedField, setCopiedField] = useState("");

  const proofInputRef = useRef(null);
  const syncedListRef = useRef(false);
  const autoLoadedRef = useRef(false);

  async function handleCopyValue(text, fieldKey, label) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldKey);
      toast.success(`${label} tersalin`);
      window.setTimeout(() => setCopiedField(""), 1800);
    } catch {
      toast.error(`Gagal menyalin ${label.toLowerCase()}.`);
    }
  }

  useEffect(() => {
    if (initialResult?.order) {
      upsertRecentOrder(initialResult.order, initialResult.order.payment_method, {
        preserveOrder: true,
      });
    }
  }, [initialResult]);

  useEffect(() => {
    if (activeUser || syncedListRef.current || localRecentOrders.length === 0) {
      return;
    }
    syncedListRef.current = true;
    syncRecentOrderStatuses(localRecentOrders, { notifyOnChange: true });
  }, [activeUser, localRecentOrders]);

  // Auto-open the highest-priority active order when visiting /cek-pesanan without query params.
  useEffect(() => {
    if (
      activeUser ||
      autoLoadedRef.current ||
      initialResult?.order ||
      initialCode ||
      localRecentOrders.length === 0
    ) {
      return;
    }

    const target =
      localRecentOrders.find(
        (item) =>
          isUnpaidOrderStatus(item.status) && item.paymentMethod !== "cod_tunai"
      ) ||
      localRecentOrders.find((item) => item.status === "dikirim") ||
      localRecentOrders.find((item) => item.status === "dikemas") ||
      localRecentOrders.find((item) => item.status === "verifikasi_bayar") ||
      localRecentOrders.find(
        (item) => !["selesai", "dibatalkan"].includes(item.status)
      ) ||
      localRecentOrders[0];

    if (!target?.orderCode || !target?.customerWhatsapp) return;
    autoLoadedRef.current = true;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/orders/track?code=${encodeURIComponent(
            target.orderCode
          )}&wa=${encodeURIComponent(target.customerWhatsapp)}`
        );
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled || !data?.order) return;
        setCode(target.orderCode);
        setWa(target.customerWhatsapp);
        setResult(data);
        upsertRecentOrder(data.order, data.order.payment_method, {
          preserveOrder: true,
        });
      } catch {
        // Biarkan form pencarian tetap siap dipakai manual
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeUser, initialCode, initialResult, localRecentOrders]);

  const activeOrderCode = result?.order?.order_code || "";
  const activeOrderWa = result?.order?.customer_whatsapp || "";
  const activeOrderStatus = result?.order?.status || "";

  const refreshActiveOrder = useCallback(async () => {
    if (!activeOrderCode || !activeOrderWa) return;
    try {
      const res = await fetch(
        `/api/orders/track?code=${encodeURIComponent(
          activeOrderCode
        )}&wa=${encodeURIComponent(activeOrderWa)}`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.order) return;

      const notif = upsertRecentOrder(data.order, data.order.payment_method, {
        preserveOrder: true,
        notifyOnChange: true,
      });
      setResult(data);
      if (notif) {
        toast.info(notif.title, { description: notif.message });
      }
    } catch {
      // Abaikan gangguan polling sementara
    }
  }, [activeOrderCode, activeOrderWa]);

  // Live refresh viewed active order every 20s so status updates appear immediately.
  useEffect(() => {
    if (
      !activeOrderCode ||
      !activeOrderWa ||
      ["selesai", "dibatalkan"].includes(activeOrderStatus)
    ) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshActiveOrder();
      }
    }, 20000);

    return () => window.clearInterval(interval);
  }, [activeOrderCode, activeOrderWa, activeOrderStatus, refreshActiveOrder]);

  const filteredRecentOrders = useMemo(
    () => recentOrders.filter((item) => matchesRecentFilter(item, recentTab)),
    [recentOrders, recentTab]
  );

  async function fetchAndSelectOrder(orderCode, orderWa, options = {}) {
    setError("");
    setUploadMsg("");
    setUploadErr("");
    setReceiptMsg("");
    setReceiptErr("");
    setConfirmCancel(false);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?code=${encodeURIComponent(
          orderCode
        )}&wa=${encodeURIComponent(orderWa)}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Pesanan tidak ditemukan.");
      }
      setCode(orderCode);
      setWa(orderWa);
      setResult(data);
      upsertRecentOrder(data.order, data.order.payment_method, {
        preserveOrder: Boolean(options.preserveOrder),
      });
    } catch (err) {
      setResult(null);
      setError(err.message);
      if (!options.silentError) {
        toast.error(err.message || "Pesanan tidak ditemukan.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();
    await fetchAndSelectOrder(code, wa);
  }

  async function handleUploadProof(e) {
    e.preventDefault();
    if (!proofFile || !result?.order) return;
    setUploadErr("");
    setUploadMsg("");
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("orderCode", result.order.order_code);
      formData.append("whatsapp", result.order.customer_whatsapp);
      formData.append("proof", proofFile);

      const res = await fetch("/api/orders/proof", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengunggah bukti pembayaran.");
      }
      setResult((prev) => ({ ...prev, order: data.order }));
      upsertRecentOrder(data.order, "qris", {
        preserveOrder: true,
        notifyOnChange: true,
      });
      if (activeUser?.id) {
        refreshAccountOrders(activeUser, { notifyOnChange: false });
      }
      setProofFile(null);
      if (proofInputRef.current) proofInputRef.current.value = "";
      setUploadMsg(
        "Bukti pembayaran tersimpan! Status pesanan kini pindah ke Menunggu Verifikasi Pembayaran."
      );
      toast.success("Bukti bayar terkirim (Menunggu Verifikasi)", {
        description:
          "Admin akan segera mengecek bukti bayar lalu memulai pengemasan 4 lapis.",
      });
    } catch (err) {
      setUploadErr(err.message);
      toast.error(err.message || "Gagal mengunggah bukti pembayaran.");
    } finally {
      setUploading(false);
    }
  }

  async function handleBuyerCancel() {
    if (!result?.order || cancelling) return;
    setCancelling(true);
    setUploadErr("");
    try {
      const res = await fetch("/api/orders/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderCode: result.order.order_code,
          whatsapp: result.order.customer_whatsapp,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal membatalkan pesanan.");
      }
      setResult((prev) => ({ ...prev, order: data.order }));
      upsertRecentOrder(data.order, data.order.payment_method, {
        preserveOrder: true,
        notifyOnChange: true,
      });
      if (activeUser?.id) {
        refreshAccountOrders(activeUser, { notifyOnChange: false });
      }
      setConfirmCancel(false);
      toast.success(`Pesanan ${data.order.order_code} dibatalkan`, {
        description: "Stok produk otomatis dikembalikan ke toko.",
      });
    } catch (err) {
      setUploadErr(err.message);
      toast.error(err.message || "Gagal membatalkan pesanan.");
    } finally {
      setCancelling(false);
    }
  }

  async function handleConfirmReceipt() {
    if (!result?.order || confirmingReceipt) return;
    setReceiptErr("");
    setReceiptMsg("");
    setConfirmingReceipt(true);
    try {
      const res = await fetch("/api/orders/confirm-receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderCode: result.order.order_code,
          whatsapp: result.order.customer_whatsapp,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Gagal mengonfirmasi penerimaan pesanan."
        );
      }
      setResult((prev) => ({ ...prev, order: data.order }));
      upsertRecentOrder(data.order, data.order.payment_method, {
        preserveOrder: true,
        notifyOnChange: true,
      });
      if (activeUser?.id) {
        refreshAccountOrders(activeUser, { notifyOnChange: false });
      }
      setReceiptMsg(
        "Terima kasih! Pesanan ditandai Selesai diterima dengan baik."
      );
      toast.success("Pesanan ditandai selesai diterima");
    } catch (err) {
      setReceiptErr(err.message);
      toast.error(err.message || "Gagal mengonfirmasi penerimaan pesanan.");
    } finally {
      setConfirmingReceipt(false);
    }
  }

  const order = result?.order;
  const paymentInfo = result?.paymentInfo;
  const qrisUrl = paymentInfo?.qris_image_url || DEFAULT_QRIS_IMAGE_URL;
  const statusMeta = order
    ? ORDER_STATUS_META[order.status] || {
        label: order.status,
        shortLabel: order.status,
        tone: "amber",
        buyerTitle: order.status,
        buyerNotice: "",
      }
    : null;

  const isOutOfTown = order?.courier === "Luar Kota via Shopee";
  const isCodCash = order?.payment_method === "cod_tunai";
  const isUnpaid = order && isUnpaidOrderStatus(order.status) && !isCodCash;
  const isVerifying = order?.status === "verifikasi_bayar";
  const isPacking =
    order && (order.status === "dikemas" || order.status === "dibayar");
  const isShipped = order?.status === "dikirim";
  const canConfirmReceipt = isShipped;
  const showQrisUploadPanel = order && !isCodCash && (isUnpaid || isVerifying);

  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-10 w-[280px] opacity-25 select-none sm:-right-14 sm:w-[340px]"
      >
        <svg viewBox="0 0 320 320" fill="none" className="h-auto w-full">
          <path
            d="M58 148 C46 92, 102 44, 166 48 C230 52, 276 96, 268 158 C260 220, 206 266, 138 258 C84 252, 68 196, 58 148 Z"
            stroke="var(--motif-stroke-canvas)"
            strokeWidth="1.4"
          />
          <path
            d="M84 150 C78 108, 120 74, 168 78 C214 82, 244 114, 238 158 C232 202, 192 232, 144 226 C106 222, 90 184, 84 150 Z"
            stroke="var(--motif-stroke-canvas)"
            strokeWidth="1.1"
            strokeDasharray="6 6"
          />
          <circle
            cx="154"
            cy="144"
            r="2.4"
            fill="var(--motif-accent-canvas)"
            fillOpacity="0.55"
          />
          <circle
            cx="186"
            cy="158"
            r="2"
            fill="var(--motif-accent-canvas)"
            fillOpacity="0.45"
          />
        </svg>
      </div>

      <div className="relative z-10 mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-forest">
              {activeUser ? "Pesanan Akun Terdaftar" : "Pesanan Saya & Pelacakan"}
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-bold tracking-[-0.02em] text-ink sm:text-4xl">
              {activeUser ? "Pesanan Saya" : "Cek Pesanan & Pembayaran QRIS"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              {activeUser
                ? `Semua pesanan akun ${activeUser.email} tersinkronisasi otomatis lintas perangkat, lengkap dengan countdown bayar QRIS dan foto bukti packing 4 lapis.`
                : "Pantau setiap tahap pesanan mulai dari Belum Bayar, Verifikasi, Sedang Dikemas 4 lapis beserta foto bukti packing, sampai Dikirim dan Selesai."}
            </p>
          </div>
          {activeUser && (
            <Link
              href="/akun"
              className="min-h-11 inline-flex shrink-0 items-center justify-center rounded-full border border-control bg-surface px-4 text-xs font-semibold text-ink hover:bg-sand transition-colors sm:text-sm"
            >
              Kelola Profil &amp; Alamat
            </Link>
          )}
        </div>

        {!activeUser && (
          <section className="rounded-2xl border border-[var(--tint-forest-border)] bg-sand p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-[0.05em] text-forest">
                  Sinkron Lintas Perangkat
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-ink">
                  Masuk untuk Melihat Semua Pesananmu Otomatis
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                  Dengan akun CimoFood, daftar pesanan, notifikasi status, dan
                  foto packing tetap tersimpan meskipun kamu berganti HP atau
                  laptop.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href="/masuk?next=/cek-pesanan"
                  className="min-h-11 inline-flex items-center rounded-full bg-chili px-5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors"
                >
                  Masuk Akun
                </Link>
                <Link
                  href="/daftar?next=/cek-pesanan"
                  className="min-h-11 inline-flex items-center rounded-full border border-control bg-surface px-4 text-sm font-semibold text-ink hover:bg-canvas transition-colors"
                >
                  Daftar
                </Link>
              </div>
            </div>
          </section>
        )}

        {activeUser && recentOrders.length === 0 && (
          <section className="rounded-2xl border border-subtle bg-surface p-6 text-center space-y-3">
            <h2 className="font-display text-xl font-bold text-ink">
              Belum Ada Pesanan di Akun Ini
            </h2>
            <p className="mx-auto max-w-md text-sm text-muted">
              Mulai pilih rasa dan ukuran Cimoring di katalog. Setiap pesanan
              baru otomatis muncul di halaman ini.
            </p>
            <div>
              <Link
                href="/katalog"
                className="min-h-11 inline-flex items-center rounded-full bg-chili px-6 text-sm font-semibold text-white hover:bg-chili-hover transition-colors"
              >
                Mulai Belanja di Katalog
              </Link>
            </div>
          </section>
        )}

        {recentOrders.length > 0 && (
          <section className="rounded-2xl border border-subtle bg-surface p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-ink">
                {activeUser
                  ? `Daftar Pesanan Akun (${recentOrders.length})`
                  : `Pesanan Kamu di Perangkat Ini (${recentOrders.length})`}
              </h2>
              <p className="text-xs text-muted">
                Filter berdasarkan tahap pesanan, lalu klik kode pesanan untuk
                melihat detail, countdown bayar, atau foto packingnya.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {RECENT_FILTER_TABS.map((tab) => {
                const count = recentOrders.filter((it) =>
                  matchesRecentFilter(it, tab.id)
                ).length;
                const active = recentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRecentTab(tab.id)}
                    className={`min-h-9 inline-flex items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                      active
                        ? "border-ink bg-ink text-canvas"
                        : "border-control bg-canvas text-ink hover:bg-sand"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        active ? "text-canvas/80" : "text-muted"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {filteredRecentOrders.length === 0 ? (
              <p className="rounded-xl border border-subtle bg-canvas px-4 py-5 text-center text-xs text-muted">
                Tidak ada pesanan pada tab ini.
              </p>
            ) : (
              <div
                ref={recentGridRef}
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
              >
                {filteredRecentOrders.map((item) => {
                  const meta = ORDER_STATUS_META[item.status] || {
                    shortLabel: item.status,
                    tone: "amber",
                  };
                  const isSelected =
                    order &&
                    order.order_code.toUpperCase() ===
                      item.orderCode.toUpperCase();
                  return (
                    <div
                      key={item.orderCode}
                      className={`flex min-w-0 w-full items-center justify-between gap-2 rounded-xl border p-3.5 transition-[transform,border-color,background-color] duration-200 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 ${
                        isSelected
                          ? "border-forest bg-sand ring-1 ring-forest"
                          : "border-subtle bg-canvas hover:border-control"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const cached = accountOrderByCode.get(
                            item.orderCode.toUpperCase()
                          );
                          if (cached && initialPaymentInfo) {
                            setCode(cached.order_code);
                            setWa(cached.customer_whatsapp);
                            setResult({
                              order: cached,
                              paymentInfo: initialPaymentInfo,
                            });
                          }
                          fetchAndSelectOrder(
                            item.orderCode,
                            item.customerWhatsapp,
                            { preserveOrder: true }
                          );
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-ink tabular-nums">
                            {item.orderCode}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${getToneBadgeClass(
                              meta.tone
                            )}`}
                          >
                            {meta.shortLabel}
                          </span>
                        </div>
                        <p className="mt-1 break-words text-xs leading-snug text-muted tabular-nums">
                          {getCourierLabel(item.courier)} |{" "}
                          {formatRupiah(item.totalAmount)}
                        </p>
                      </button>

                      {!activeUser && (
                        <motion.button
                          type="button"
                          onClick={() => {
                            removeRecentOrder(item.orderCode);
                            toast(
                              `Kode ${item.orderCode} dihapus dari perangkat ini`
                            );
                          }}
                          aria-label={`Hapus ${item.orderCode} dari daftar`}
                          {...pressProps}
                          className="min-h-11 shrink-0 rounded-md px-2 text-xs font-medium text-muted hover:text-chili-hover transition-colors"
                        >
                          Hapus
                        </motion.button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeUser ? (
          <details className="rounded-2xl border border-subtle bg-surface p-5">
            <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-ink">
              Lacak pesanan lama secara manual pakai Kode Pesanan &amp; WhatsApp
            </summary>
            <form
              onSubmit={handleSearch}
              className="mt-4 grid gap-4 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-5">
                <label
                  htmlFor="track-code"
                  className="block text-sm font-semibold text-ink"
                >
                  Kode Pesanan
                </label>
                <input
                  id="track-code"
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Contoh: CF-261208-A1B2"
                  className="mt-1.5 min-h-11 w-full rounded-md border border-control bg-canvas px-3.5 text-sm uppercase text-ink placeholder:text-muted"
                />
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="track-wa"
                  className="block text-sm font-semibold text-ink"
                >
                  Nomor HP / WhatsApp
                </label>
                <input
                  id="track-wa"
                  type="tel"
                  required
                  value={wa}
                  onChange={(e) => setWa(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="mt-1.5 min-h-11 w-full rounded-md border border-control bg-canvas px-3.5 text-sm text-ink placeholder:text-muted"
                />
              </div>

              <div className="sm:col-span-3">
                <motion.button
                  type="submit"
                  disabled={loading}
                  {...getPressProps(reduceMotion, loading)}
                  className="min-h-11 w-full rounded-full bg-chili px-5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors disabled:opacity-60"
                >
                  {loading ? "Mencari..." : "Cek Pesanan"}
                </motion.button>
              </div>
            </form>
          </details>
        ) : (
          <form
            onSubmit={handleSearch}
            className="grid gap-4 rounded-2xl border border-subtle bg-surface p-6 sm:grid-cols-12 sm:items-end"
          >
            <div className="sm:col-span-12">
              <p className="text-xs font-semibold text-muted">
                Lacak Manual (tanpa login, cocok untuk pesanan lama)
              </p>
            </div>
            <div className="sm:col-span-5">
              <label
                htmlFor="track-code"
                className="block text-sm font-semibold text-ink"
              >
                Kode Pesanan
              </label>
              <input
                id="track-code"
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Contoh: CF-261208-A1B2"
                className="mt-1.5 min-h-11 w-full rounded-md border border-control bg-canvas px-3.5 text-sm uppercase text-ink placeholder:text-muted"
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="track-wa"
                className="block text-sm font-semibold text-ink"
              >
                Nomor HP / WhatsApp
              </label>
              <input
                id="track-wa"
                type="tel"
                required
                value={wa}
                onChange={(e) => setWa(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="mt-1.5 min-h-11 w-full rounded-md border border-control bg-canvas px-3.5 text-sm text-ink placeholder:text-muted"
              />
            </div>

            <div className="sm:col-span-3">
              <motion.button
                type="submit"
                disabled={loading}
                {...getPressProps(reduceMotion, loading)}
                className="min-h-11 w-full rounded-full bg-chili px-5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors disabled:opacity-60"
              >
                {loading ? "Mencari..." : "Cek Pesanan"}
              </motion.button>
            </div>
          </form>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-chili bg-surface p-4 text-sm font-medium text-chili-hover"
          >
            {error}
          </div>
        )}

        {!order && !loading && !error && (
          <div className="rounded-2xl border border-subtle bg-sand p-6 space-y-5">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-bold text-ink">
                Info Pembayaran Resmi CimoFood
              </h2>
              <p className="text-sm text-muted">
                Pilih kode pesanan di atas atau masukkan Kode Pesanan dan Nomor
                HP / WhatsApp untuk memantau progresnya. Pembayaran QRIS
                memiliki batas waktu 24 jam dan otomatis batal jika belum
                diunggah bukti bayarnya.
              </p>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="inline-block w-fit rounded-xl border border-subtle bg-white p-2.5">
                <img
                  src={DEFAULT_QRIS_IMAGE_URL}
                  alt="QRIS Resmi TOKO ANDREAS CimoFood"
                  width="220"
                  height="295"
                  className="h-auto w-48 max-w-full rounded object-contain"
                />
              </div>
              <div className="space-y-2 text-xs leading-relaxed text-muted">
                <p className="font-semibold text-ink">
                  QRIS TOKO ANDREAS (NMID: ID1026492784321)
                </p>
                <p>
                  Area Purwokerto &amp; sekitarnya bisa pilih COD tunai di
                  tempat (langsung dikemas) atau QRIS di awal. Pesanan luar kota
                  via Shopee wajib bayar QRIS di awal dalam 24 jam.
                </p>
                <a
                  href={DEFAULT_QRIS_IMAGE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center font-semibold text-forest underline-offset-2 hover:underline"
                >
                  Buka / Unduh Gambar QRIS Penuh
                </a>
              </div>
            </div>
          </div>
        )}

        {order && statusMeta && (
          <motion.div
            key={order.order_code}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={TRANSITION.reveal}
            className="space-y-6"
          >
            <section className="rounded-2xl border border-subtle bg-surface p-6 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-subtle pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
                    Kode Pesanan
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-2xl font-bold tracking-[-0.01em] text-ink tabular-nums sm:text-3xl">
                      {order.order_code}
                    </h2>
                    <motion.button
                      type="button"
                      onClick={() =>
                        handleCopyValue(
                          order.order_code,
                          "code",
                          "Kode pesanan"
                        )
                      }
                      {...pressProps}
                      className="min-h-10 inline-flex items-center gap-1.5 rounded-full border border-control bg-canvas px-3.5 text-xs font-semibold text-ink hover:bg-sand transition-colors"
                    >
                      <span>
                        {copiedField === "code" ? "Tersalin" : "Salin Kode"}
                      </span>
                    </motion.button>
                  </div>
                  <p className="mt-1.5 text-sm text-muted">
                    Penerima:{" "}
                    <span className="font-medium text-ink">
                      {order.customer_name}
                    </span>{" "}
                    · {getCourierLabel(order.courier)} ·{" "}
                    <span className="font-medium text-forest">
                      {getPaymentMethodLabel(order.payment_method)}
                    </span>
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${getToneBadgeClass(
                    statusMeta.tone
                  )}`}
                >
                  {statusMeta.label}
                </span>
              </div>

              <OrderProgressTracker
                status={order.status}
                isOutOfTown={isOutOfTown}
                isCodCash={isCodCash}
                cancelReason={order.cancel_reason}
              />

              {isUnpaid && (
                <div className="space-y-3">
                  <OrderCountdown
                    expiresAt={order.payment_expires_at}
                    createdAt={order.created_at}
                    onExpired={refreshActiveOrder}
                  />
                  <div
                    role="alert"
                    className="flex flex-col gap-3 rounded-xl border border-chili/45 bg-[var(--tint-chili-soft)] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="text-xs leading-relaxed text-ink sm:text-sm">
                      <p className="font-bold text-chili-hover">
                        {statusMeta.buyerTitle}
                      </p>
                      <p className="mt-1 text-muted">{statusMeta.buyerNotice}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {confirmCancel ? (
                        <>
                          <button
                            type="button"
                            disabled={cancelling}
                            onClick={handleBuyerCancel}
                            className="min-h-10 rounded-full bg-chili px-4 text-xs font-semibold text-white hover:bg-chili-hover disabled:opacity-60"
                          >
                            {cancelling ? "Membatalkan..." : "Ya, Batalkan"}
                          </button>
                          <button
                            type="button"
                            disabled={cancelling}
                            onClick={() => setConfirmCancel(false)}
                            className="min-h-10 rounded-full border border-control bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-sand"
                          >
                            Tidak
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancel(true)}
                          className="min-h-10 rounded-full border border-chili/50 bg-surface px-4 text-xs font-semibold text-chili-hover hover:bg-canvas"
                        >
                          Batalkan Pesanan
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {isVerifying && (
                <div
                  role="status"
                  className="rounded-xl border border-control bg-sand p-4 text-xs leading-relaxed text-ink sm:text-sm"
                >
                  <p className="font-bold text-ink">{statusMeta.buyerTitle}</p>
                  <p className="mt-1 text-muted">{statusMeta.buyerNotice}</p>
                </div>
              )}

              {isPacking && (
                <div
                  role="status"
                  className="rounded-xl border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] p-4 text-xs leading-relaxed text-ink sm:text-sm"
                >
                  <p className="font-bold text-[var(--tint-forest-ink)]">
                    {statusMeta.buyerTitle}
                  </p>
                  <p className="mt-1 text-muted">{statusMeta.buyerNotice}</p>
                </div>
              )}

              {isShipped && (
                <div
                  role="status"
                  className="rounded-xl border border-forest bg-[var(--tint-forest-soft)] p-4 text-xs leading-relaxed text-ink sm:text-sm"
                >
                  <p className="font-bold text-[var(--tint-forest-ink)]">
                    {statusMeta.buyerTitle}
                  </p>
                  <p className="mt-1 text-muted">{statusMeta.buyerNotice}</p>
                </div>
              )}

              {canConfirmReceipt && (
                <div className="rounded-2xl border border-forest bg-sand p-5 space-y-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink">
                      Pesanan Sudah Diterima dengan Baik?
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Setelah menerima paket COD atau kiriman Shopee dan
                      mengecek isinya, tekan tombol di bawah untuk menandai
                      pesanan selesai.
                    </p>
                  </div>

                  {receiptErr && (
                    <p
                      role="alert"
                      className="text-xs font-semibold text-chili-hover"
                    >
                      {receiptErr}
                    </p>
                  )}

                  <motion.button
                    type="button"
                    onClick={handleConfirmReceipt}
                    disabled={confirmingReceipt}
                    {...getPressProps(reduceMotion, confirmingReceipt)}
                    className="min-h-11 rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition-opacity disabled:opacity-60"
                  >
                    {confirmingReceipt
                      ? "Menyimpan Konfirmasi..."
                      : "Pesanan Sudah Diterima (Selesai)"}
                  </motion.button>
                </div>
              )}

              {receiptMsg && (
                <div
                  role="status"
                  className="rounded-xl border border-forest bg-sand p-4 text-sm font-semibold text-forest"
                >
                  {receiptMsg}
                </div>
              )}

              {order.tracking_number && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest bg-sand p-4">
                  <div>
                    <p className="text-xs font-semibold text-forest">
                      Nomor Resi / Referensi Pengiriman (
                      {getCourierLabel(order.courier)})
                    </p>
                    <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
                      {order.tracking_number}
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    onClick={() =>
                      handleCopyValue(
                        order.tracking_number,
                        "resi",
                        "Nomor resi"
                      )
                    }
                    {...pressProps}
                    className="min-h-10 rounded-full border border-control bg-surface px-4 text-xs font-semibold text-ink hover:bg-canvas transition-colors"
                  >
                    {copiedField === "resi" ? "Tersalin" : "Salin Resi"}
                  </motion.button>
                </div>
              )}

              {order.packing_proof_signed_url && (
                <div className="rounded-xl border border-forest/45 bg-canvas p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-ink">
                        Foto Bukti Packing Aman 4 Lapis
                      </p>
                      <p className="text-xs text-muted">
                        Dokumentasi paket kamu dari admin sebelum diserahkan ke
                        kurir.
                      </p>
                    </div>
                    <a
                      href={order.packing_proof_signed_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
                    >
                      Buka Foto Penuh
                    </a>
                  </div>
                  <img
                    src={order.packing_proof_signed_url}
                    alt={`Foto bukti packing pesanan ${order.order_code}`}
                    width="640"
                    height="480"
                    className="max-h-72 w-full rounded-lg bg-surface object-contain"
                  />
                </div>
              )}

              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="text-sm font-semibold text-ink">
                    Daftar Produk
                  </h3>
                  <ul className="mt-2 space-y-2 text-sm">
                    {(order.items || []).map((it, idx) => (
                      <li
                        key={it.id || idx}
                        className="flex justify-between border-b border-subtle pb-1.5"
                      >
                        <span className="text-ink">
                          {it.product_name} ({it.size_label}) x{it.quantity}
                        </span>
                        <span className="font-medium text-ink tabular-nums">
                          {formatRupiah(it.unit_sell_price * it.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs text-muted">
                    <strong className="text-ink">Alamat / Titik COD:</strong>{" "}
                    {order.shipping_address}
                  </p>
                </div>

                <dl className="space-y-2 rounded-xl border border-subtle bg-canvas p-4 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">Subtotal Produk</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {formatRupiah(order.subtotal_sell)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Biaya Packing 4 Lapis</dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {formatRupiah(order.packing_fee)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">
                      {isOutOfTown ? "Ongkir Shopee" : "Biaya Antar"}
                    </dt>
                    <dd className="font-medium text-ink tabular-nums">
                      {order.shipping_cost > 0
                        ? formatRupiah(order.shipping_cost)
                        : isOutOfTown
                        ? "Diupdate admin"
                        : formatRupiah(0)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-subtle pt-2.5 text-base">
                    <dt className="font-bold text-ink">Total Tagihan</dt>
                    <dd className="font-bold text-ink">
                      <SlidingRupiah amount={order.total_amount} />
                    </dd>
                  </div>
                </dl>
              </div>
            </section>

            {isCodCash && order.status !== "dibatalkan" && (
              <section className="rounded-2xl border border-subtle bg-surface p-5 text-sm text-muted">
                <p className="font-semibold text-ink">
                  Metode Pembayaran: Bayar Tunai di Tempat (COD)
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Tidak perlu unggah bukti QRIS. Siapkan pembayaran tunai{" "}
                  <strong className="text-ink tabular-nums">
                    {formatRupiah(order.total_amount)}
                  </strong>{" "}
                  saat kurir tiba di alamat tujuan.
                </p>
              </section>
            )}

            {showQrisUploadPanel && (
              <section className="rounded-2xl border border-subtle bg-surface p-6 space-y-5">
                <div className="space-y-1">
                  <h3 className="font-display text-xl font-bold text-ink">
                    Pembayaran QRIS TOKO ANDREAS &amp; Bukti Bayar
                  </h3>
                  <p className="text-xs leading-relaxed text-muted">
                    {isUnpaid
                      ? "Scan QRIS resmi di bawah sesuai total tagihan, lalu unggah bukti bayarnya sebelum waktu 24 jam berakhir."
                      : "Bukti pembayaran kamu sudah masuk. Jika ingin mengganti foto bukti yang lebih jelas, kamu masih bisa mengunggah ulang di bawah ini."}
                  </p>
                </div>

                <div className="rounded-xl border border-subtle bg-sand p-4 space-y-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="inline-block w-fit rounded-xl border border-subtle bg-white p-2.5 shadow-sm">
                      <img
                        src={qrisUrl}
                        alt="QRIS Resmi TOKO ANDREAS CimoFood"
                        width="220"
                        height="295"
                        className="h-auto w-52 max-w-full rounded object-contain"
                      />
                    </div>
                    <div className="flex-1 space-y-3 text-sm">
                      <div>
                        <p className="font-semibold text-ink">
                          Tujuan Pembayaran Resmi:
                        </p>
                        <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-muted">
                          {paymentInfo?.bank_info ||
                            "QRIS Resmi TOKO ANDREAS (NMID: ID1026492784321)"}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2.5">
                        <a
                          href={qrisUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 items-center rounded-full border border-control bg-surface px-4 text-xs font-semibold text-ink hover:bg-canvas"
                        >
                          Buka / Unduh QRIS
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {order.payment_proof_signed_url && (
                  <div className="rounded-xl border border-subtle bg-canvas p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-forest">
                        Bukti Pembayaran Terunggah
                      </p>
                      <a
                        href={order.payment_proof_signed_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
                      >
                        Lihat Gambar
                      </a>
                    </div>
                    <img
                      src={order.payment_proof_signed_url}
                      alt={`Bukti pembayaran ${order.order_code}`}
                      width="480"
                      height="360"
                      className="max-h-52 w-full rounded-lg bg-surface object-contain"
                    />
                  </div>
                )}

                {uploadMsg && (
                  <div
                    role="status"
                    className="rounded-lg border border-forest bg-sand p-3.5 text-sm font-medium text-forest"
                  >
                    {uploadMsg}
                  </div>
                )}
                {uploadErr && (
                  <div
                    role="alert"
                    className="rounded-lg border border-chili bg-canvas p-3.5 text-sm font-medium text-chili-hover"
                  >
                    {uploadErr}
                  </div>
                )}

                <form onSubmit={handleUploadProof} className="space-y-3">
                  <div>
                    <label
                      htmlFor="payment-proof-input"
                      className="block text-sm font-semibold text-ink"
                    >
                      Unggah Bukti Bayar QRIS
                    </label>
                    <p className="mt-0.5 text-xs text-muted">
                      Format JPG, PNG, atau WebP maksimal 2 MB.
                    </p>
                    <input
                      ref={proofInputRef}
                      id="payment-proof-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      required
                      onChange={(e) =>
                        setProofFile(e.target.files?.[0] || null)
                      }
                      className="mt-1.5 block w-full rounded-md border border-control bg-canvas p-2.5 text-sm text-ink"
                    />
                  </div>

                  <motion.button
                    type="submit"
                    disabled={uploading || !proofFile}
                    {...getPressProps(reduceMotion, uploading || !proofFile)}
                    className="min-h-11 rounded-full bg-chili px-6 py-2.5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors disabled:opacity-60"
                  >
                    {uploading
                      ? "Mengunggah Bukti..."
                      : order.payment_proof_url
                      ? "Ganti Bukti Pembayaran"
                      : "Kirim Bukti Pembayaran"}
                  </motion.button>
                </form>
              </section>
            )}

            {!showQrisUploadPanel && order.payment_proof_signed_url && (
              <section className="rounded-2xl border border-subtle bg-surface p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-forest">
                    Arsip Bukti Pembayaran QRIS (Terverifikasi)
                  </p>
                  <a
                    href={order.payment_proof_signed_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
                  >
                    Lihat Penuh
                  </a>
                </div>
                <img
                  src={order.payment_proof_signed_url}
                  alt={`Bukti pembayaran ${order.order_code}`}
                  width="480"
                  height="360"
                  className="max-h-48 w-full rounded-lg bg-canvas object-contain"
                />
              </section>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
