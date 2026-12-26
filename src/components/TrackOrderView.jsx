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
  broadcastOrderUpdate,
  pushOrderNotification,
  toOrderSummaryItem,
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
  const {
    user,
    loading: authLoading,
    accountOrders: liveAccountOrders,
    ordersLoaded,
    refreshAccountOrders,
  } = useAuth();
  const activeUser = authLoading ? initialUser : user;
  const effectiveAccountOrders = useMemo(() => {
    if (!activeUser) return [];
    if (!authLoading && ordersLoaded) {
      return liveAccountOrders;
    }
    return liveAccountOrders.length > 0
      ? liveAccountOrders
      : initialAccountOrders;
  }, [
    activeUser,
    authLoading,
    ordersLoaded,
    liveAccountOrders,
    initialAccountOrders,
  ]);
  const recentOrders = useMemo(() => {
    if (!activeUser) return [];
    return effectiveAccountOrders.map(toOrderSummaryItem).filter(Boolean);
  }, [activeUser, effectiveAccountOrders]);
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

      setResult(data);
      if (activeUser?.id) {
        await refreshAccountOrders(activeUser, {
          notifyOnChange: true,
          showToast: true,
        });
      }
    } catch {
      // Abaikan gangguan polling sementara
    }
  }, [activeOrderCode, activeOrderWa, activeUser, refreshAccountOrders]);

  // Live refresh viewed active order every 10s so status updates appear immediately.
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
    }, 10000);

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
      pushOrderNotification({
        userId: activeUser?.id,
        orderCode: data.order.order_code,
        customerWhatsapp: data.order.customer_whatsapp,
        status: data.order.status,
        type: "verifying",
        title: `Bukti bayar ${data.order.order_code} terkirim`,
        message:
          "Bukti pembayaran QRIS kamu sudah diterima dan sedang menunggu verifikasi admin.",
        dedupeKey: `order:${data.order.order_code}:status:verifikasi_bayar`,
      });
      broadcastOrderUpdate({
        orderCode: data.order.order_code,
        status: data.order.status,
      });
      if (activeUser?.id) {
        refreshAccountOrders(activeUser, { notifyOnChange: true });
      }
      setProofFile(null);
      if (proofInputRef.current) proofInputRef.current.value = "";
      setUploadMsg(
        "Bukti pembayaran tersimpan. Status pesanan kini pindah ke Menunggu Verifikasi Pembayaran."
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
      pushOrderNotification({
        userId: activeUser?.id,
        orderCode: data.order.order_code,
        customerWhatsapp: data.order.customer_whatsapp,
        status: data.order.status,
        type: "cancelled",
        title: `Pesanan ${data.order.order_code} dibatalkan`,
        message:
          data.order.cancel_reason ||
          "Pesanan dibatalkan dan stok produk otomatis dikembalikan ke toko.",
        dedupeKey: `order:${data.order.order_code}:status:dibatalkan`,
      });
      broadcastOrderUpdate({
        orderCode: data.order.order_code,
        status: data.order.status,
      });
      if (activeUser?.id) {
        refreshAccountOrders(activeUser, { notifyOnChange: true });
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
      pushOrderNotification({
        userId: activeUser?.id,
        orderCode: data.order.order_code,
        customerWhatsapp: data.order.customer_whatsapp,
        status: data.order.status,
        type: "completed",
        title: `Pesanan ${data.order.order_code} selesai`,
        message: "Terima kasih sudah mengonfirmasi penerimaan Cimoring!",
        dedupeKey: `order:${data.order.order_code}:status:selesai`,
      });
      broadcastOrderUpdate({
        orderCode: data.order.order_code,
        status: data.order.status,
      });
      if (activeUser?.id) {
        refreshAccountOrders(activeUser, { notifyOnChange: true });
      }
      setReceiptMsg(
        "Terima kasih. Pesanan ditandai Selesai diterima dengan baik."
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 space-y-7">
      {/* Compact Editorial Header */}
      <section className="flex flex-col gap-4 border-b border-subtle pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
            Cek Pesanan &amp; Pembayaran QRIS
          </h1>
          <p className="text-sm leading-relaxed text-muted sm:text-base">
            Pantau status kemasan 4 lapis, unggah bukti QRIS, dan lihat resi
            pengiriman kamu.
          </p>
        </div>

        {activeUser ? (
          <Link
            href="/akun"
            className="min-h-10 inline-flex shrink-0 items-center justify-center rounded-full border border-subtle bg-surface px-4 text-xs font-semibold text-ink hover:border-control hover:bg-sand transition-colors sm:text-sm"
          >
            Kelola Profil &amp; Alamat
          </Link>
        ) : (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm md:justify-end">
            <span className="text-muted">
              Sudah punya akun? Sinkronkan semua pesanan otomatis
            </span>
            <div className="inline-flex items-center gap-3 shrink-0">
              <Link
                href="/masuk?next=/cek-pesanan"
                className="font-semibold text-forest underline-offset-4 hover:underline"
              >
                Masuk
              </Link>
              <span className="text-subtle" aria-hidden="true">
                |
              </span>
              <Link
                href="/daftar?next=/cek-pesanan"
                className="font-semibold text-ink underline-offset-4 hover:underline"
              >
                Daftar
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Logged-in Empty Account Orders */}
      {activeUser && recentOrders.length === 0 && (
        <section className="rounded-2xl border border-subtle bg-surface p-6 text-center space-y-3">
          <h2 className="font-display text-xl font-semibold text-ink">
            Belum Ada Pesanan di Akun Ini
          </h2>
          <p className="mx-auto max-w-md text-sm text-muted">
            Mulai pilih rasa dan ukuran Cimoring di katalog. Setiap pesanan baru
            otomatis muncul di halaman ini.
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

      {/* Logged-in Shopee-style Filter Tabs & Order Cards */}
      {activeUser && recentOrders.length > 0 && (
        <section className="rounded-2xl border border-subtle bg-surface p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                Pesanan Akun ({recentOrders.length})
              </h2>
              <p className="text-xs text-muted">
                Pilih kode pesanan untuk melihat progres, batas waktu QRIS, atau
                foto bukti packing.
              </p>
            </div>
            <span className="text-xs text-muted">{activeUser.email}</span>
          </div>

          <div
            role="tablist"
            aria-label="Filter status pesanan"
            className="flex flex-wrap gap-1.5"
          >
            {RECENT_FILTER_TABS.map((tab) => {
              const count = recentOrders.filter((it) =>
                matchesRecentFilter(it, tab.id)
              ).length;
              const active = recentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRecentTab(tab.id)}
                  className={`min-h-9 inline-flex items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-ink bg-ink text-canvas"
                      : "border-subtle bg-canvas text-ink hover:border-control hover:bg-sand"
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
            <p className="rounded-xl border border-subtle bg-canvas px-4 py-6 text-center text-xs text-muted">
              Tidak ada pesanan pada tahap ini.
            </p>
          ) : (
            <div
              ref={recentGridRef}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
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
                const showCompactTimer =
                  isUnpaidOrderStatus(item.status) &&
                  item.paymentMethod !== "cod_tunai";

                return (
                  <button
                    key={item.orderCode}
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
                        item.customerWhatsapp
                      );
                    }}
                    className={`flex min-w-0 w-full flex-col gap-2 rounded-xl border p-4 text-left transition-colors ${
                      isSelected
                        ? "border-ink bg-sand"
                        : "border-subtle bg-canvas hover:border-control hover:bg-surface"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-ink tabular-nums">
                        {item.orderCode}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getToneBadgeClass(
                          meta.tone
                        )}`}
                      >
                        {meta.shortLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted tabular-nums">
                      <span className="truncate">
                        {getCourierLabel(item.courier)}
                      </span>
                      <span className="font-semibold text-ink">
                        {formatRupiah(item.totalAmount)}
                      </span>
                    </div>

                    {showCompactTimer && (
                      <div className="pt-0.5">
                        <OrderCountdown
                          expiresAt={item.paymentExpiresAt}
                          createdAt={item.createdAt}
                          compact
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Horizontal Lookup Form (Hero when guest; clean details toggle when logged in) */}
      {activeUser ? (
        <details className="rounded-2xl border border-subtle bg-surface px-5 py-4">
          <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-ink transition-colors">
            Lacak pesanan lain secara manual dengan Kode Pesanan &amp; WhatsApp
          </summary>
          <form
            onSubmit={handleSearch}
            className="mt-4 grid gap-4 sm:grid-cols-12 sm:items-end"
          >
            <div className="sm:col-span-5">
              <label
                htmlFor="track-code"
                className="block text-xs font-medium text-muted"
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
                className="mt-1.5 min-h-11 w-full rounded-lg border border-subtle bg-canvas px-4 text-sm uppercase text-ink tabular-nums placeholder:text-muted focus:border-ink focus:outline-none transition-colors"
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="track-wa"
                className="block text-xs font-medium text-muted"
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
                className="mt-1.5 min-h-11 w-full rounded-lg border border-subtle bg-canvas px-4 text-sm text-ink tabular-nums placeholder:text-muted focus:border-ink focus:outline-none transition-colors"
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
          className="grid gap-4 rounded-2xl border border-subtle bg-surface p-5 sm:grid-cols-12 sm:items-end sm:p-6"
        >
          <div className="sm:col-span-5">
            <label
              htmlFor="track-code"
              className="block text-xs font-medium text-ink"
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
              className="mt-1.5 min-h-11 w-full rounded-lg border border-subtle bg-canvas px-4 text-sm uppercase text-ink tabular-nums placeholder:text-muted focus:border-ink focus:outline-none transition-colors"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="track-wa"
              className="block text-xs font-medium text-ink"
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
              className="mt-1.5 min-h-11 w-full rounded-lg border border-subtle bg-canvas px-4 text-sm text-ink tabular-nums placeholder:text-muted focus:border-ink focus:outline-none transition-colors"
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
          className="rounded-xl border border-chili bg-[var(--tint-chili-soft)] px-4 py-3.5 text-sm font-medium text-chili-hover"
        >
          {error}
        </div>
      )}

      {/* Idle Info Card (before an order is selected) */}
      {!order && !loading && !error && (
        <section className="rounded-2xl border border-subtle bg-sand p-6">
          <div className="grid gap-6 sm:grid-cols-12 items-center">
            <div className="sm:col-span-4 flex flex-col items-center gap-2">
              <div className="w-full max-w-[210px] rounded-xl border border-subtle bg-white p-2.5">
                <img
                  src={DEFAULT_QRIS_IMAGE_URL}
                  alt="QRIS Resmi TOKO ANDREAS CimoFood"
                  width="220"
                  height="295"
                  className="h-auto w-full rounded object-contain"
                />
              </div>
              <a
                href={DEFAULT_QRIS_IMAGE_URL}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
              >
                Buka / Unduh QRIS Penuh
              </a>
            </div>

            <div className="sm:col-span-8 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-forest">
                Pembayaran Resmi CimoFood
              </p>
              <h2 className="font-display text-2xl font-semibold text-ink">
                QRIS TOKO ANDREAS (NMID: ID1026492784321)
              </h2>
              <p className="text-sm leading-relaxed text-muted">
                {activeUser
                  ? "Pilih salah satu kode pesanan di atas atau gunakan pencarian manual untuk melihat progres 5 tahap, foto bukti packing 4 lapis, dan formulir unggah bukti bayar."
                  : "Masukkan Kode Pesanan dan Nomor HP / WhatsApp pada form di atas untuk melihat progres 5 tahap, foto bukti packing 4 lapis, dan mengunggah bukti pembayaran QRIS."}
              </p>
              <p className="text-xs leading-relaxed text-muted">
                Area Purwokerto tersedia pilihan COD tunai atau QRIS di awal.
                Pesanan luar kota via Shopee menggunakan QRIS dengan batas waktu
                24 jam.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Active Order Detail Card */}
      {order && statusMeta && (
        <motion.div
          key={order.order_code}
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={TRANSITION.reveal}
          className="space-y-6"
        >
          <section className="rounded-2xl border border-subtle bg-surface p-5 sm:p-8 space-y-7">
            {/* Order Header & Status Pill */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-subtle pb-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="text-xs font-medium text-muted">
                    Kode Pesanan
                  </span>
                  <h2 className="font-display text-2xl font-semibold tracking-[-0.01em] text-ink tabular-nums sm:text-3xl">
                    {order.order_code}
                  </h2>
                  <motion.button
                    type="button"
                    onClick={() =>
                      handleCopyValue(order.order_code, "code", "Kode pesanan")
                    }
                    {...pressProps}
                    className="min-h-8 inline-flex items-center rounded-full border border-subtle bg-canvas px-3 text-xs font-semibold text-ink hover:border-control hover:bg-sand transition-colors"
                  >
                    {copiedField === "code" ? "Tersalin" : "Salin Kode"}
                  </motion.button>
                </div>
                <p className="mt-1.5 text-xs sm:text-sm text-muted">
                  Penerima{" "}
                  <span className="font-medium text-ink">
                    {order.customer_name}
                  </span>{" "}
                  · {getCourierLabel(order.courier)} ·{" "}
                  <span className="font-medium text-forest">
                    {getPaymentMethodLabel(order.payment_method)}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isUnpaid && (
                  <OrderCountdown
                    expiresAt={order.payment_expires_at}
                    createdAt={order.created_at}
                    compact
                  />
                )}
                <span
                  className={`inline-flex items-center rounded-full px-3.5 py-1 text-xs font-semibold ${getToneBadgeClass(
                    statusMeta.tone
                  )}`}
                >
                  {statusMeta.label}
                </span>
              </div>
            </div>

            {/* 5-Stage Animated Circular SVG Icon Stepper */}
            <OrderProgressTracker
              status={order.status}
              isOutOfTown={isOutOfTown}
              isCodCash={isCodCash}
              cancelReason={order.cancel_reason}
            />

            {/* Contextual Status Notices & Actions */}
            {isUnpaid && (
              <div className="space-y-3">
                <OrderCountdown
                  expiresAt={order.payment_expires_at}
                  createdAt={order.created_at}
                  onExpired={refreshActiveOrder}
                />
                <div
                  role="alert"
                  className="flex flex-col gap-3 rounded-xl border border-chili/35 bg-[var(--tint-chili-soft)] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="text-xs leading-relaxed text-ink sm:text-sm">
                    <p className="font-semibold text-chili-hover">
                      {statusMeta.buyerTitle}
                    </p>
                    <p className="mt-0.5 text-muted">
                      {statusMeta.buyerNotice}
                    </p>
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
                          className="min-h-10 rounded-full border border-subtle bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-sand"
                        >
                          Tidak
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(true)}
                        className="min-h-10 rounded-full border border-chili/45 bg-surface px-4 text-xs font-semibold text-chili-hover hover:bg-canvas transition-colors"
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
                className="rounded-xl border border-subtle bg-sand px-4 py-3.5 text-xs leading-relaxed text-ink sm:text-sm"
              >
                <p className="font-semibold text-ink">
                  {statusMeta.buyerTitle}
                </p>
                <p className="mt-0.5 text-muted">{statusMeta.buyerNotice}</p>
              </div>
            )}

            {isPacking && (
              <div
                role="status"
                className="rounded-xl border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-4 py-3.5 text-xs leading-relaxed text-ink sm:text-sm"
              >
                <p className="font-semibold text-[var(--tint-forest-ink)]">
                  {statusMeta.buyerTitle}
                </p>
                <p className="mt-0.5 text-muted">{statusMeta.buyerNotice}</p>
              </div>
            )}

            {isShipped && (
              <div
                role="status"
                className="rounded-xl border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-4 py-3.5 text-xs leading-relaxed text-ink sm:text-sm"
              >
                <p className="font-semibold text-[var(--tint-forest-ink)]">
                  {statusMeta.buyerTitle}
                </p>
                <p className="mt-0.5 text-muted">{statusMeta.buyerNotice}</p>
              </div>
            )}

            {canConfirmReceipt && (
              <div className="flex flex-col gap-4 rounded-xl border border-forest/50 bg-sand p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-semibold text-ink">
                    Pesanan Sudah Diterima dengan Baik?
                  </h3>
                  <p className="text-xs leading-relaxed text-muted">
                    Konfirmasi setelah kamu menerima paket dan memastikan isinya
                    utuh.
                  </p>
                  {receiptErr && (
                    <p
                      role="alert"
                      className="pt-1 text-xs font-semibold text-chili-hover"
                    >
                      {receiptErr}
                    </p>
                  )}
                </div>

                <motion.button
                  type="button"
                  onClick={handleConfirmReceipt}
                  disabled={confirmingReceipt}
                  {...getPressProps(reduceMotion, confirmingReceipt)}
                  className="min-h-11 shrink-0 rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition-opacity disabled:opacity-60"
                >
                  {confirmingReceipt
                    ? "Menyimpan..."
                    : "Pesanan Sudah Diterima"}
                </motion.button>
              </div>
            )}

            {receiptMsg && (
              <div
                role="status"
                className="rounded-xl border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-4 py-3.5 text-sm font-semibold text-[var(--tint-forest-ink)]"
              >
                {receiptMsg}
              </div>
            )}

            {order.tracking_number && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-subtle bg-sand px-5 py-4">
                <div>
                  <p className="text-xs font-semibold text-forest">
                    Nomor Resi / Referensi ({getCourierLabel(order.courier)})
                  </p>
                  <p className="mt-0.5 font-display text-xl font-semibold text-ink tabular-nums sm:text-2xl">
                    {order.tracking_number}
                  </p>
                </div>
                <motion.button
                  type="button"
                  onClick={() =>
                    handleCopyValue(order.tracking_number, "resi", "Nomor resi")
                  }
                  {...pressProps}
                  className="min-h-10 rounded-full border border-subtle bg-surface px-4 text-xs font-semibold text-ink hover:border-control hover:bg-canvas transition-colors"
                >
                  {copiedField === "resi" ? "Tersalin" : "Salin Resi"}
                </motion.button>
              </div>
            )}

            {order.packing_proof_signed_url && (
              <div className="rounded-xl border border-subtle bg-canvas p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Foto Bukti Packing 4 Lapis
                    </p>
                    <p className="text-xs text-muted">
                      Dokumentasi paket sebelum diserahkan ke kurir.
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
                  className="max-h-72 w-full rounded-lg border border-subtle bg-surface object-contain"
                />
              </div>
            )}

            {/* Bottom Split: Rincian Tagihan + Balanced Side-by-Side QRIS & Upload */}
            <div className="grid gap-6 border-t border-subtle pt-6 lg:grid-cols-12 items-start">
              <div
                className={`${
                  showQrisUploadPanel ? "lg:col-span-5" : "lg:col-span-12"
                } flex flex-col gap-4`}
              >
                <h3 className="font-display text-lg font-semibold text-ink">
                  Rincian Tagihan
                </h3>

                <div
                  className={`rounded-xl border border-subtle bg-canvas p-5 ${
                    showQrisUploadPanel
                      ? "space-y-4"
                      : "grid gap-6 md:grid-cols-2"
                  }`}
                >
                  <div className="space-y-3">
                    <ul className="space-y-2 text-sm">
                      {(order.items || []).map((it, idx) => (
                        <li
                          key={it.id || idx}
                          className="flex items-start justify-between gap-3"
                        >
                          <span className="text-ink">
                            {it.product_name} {it.size_label} ({it.quantity}x)
                          </span>
                          <span className="shrink-0 font-medium text-ink tabular-nums">
                            {formatRupiah(it.unit_sell_price * it.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <p className="border-t border-subtle pt-3 text-xs leading-relaxed text-muted">
                      <span className="font-semibold text-ink">
                        Alamat / Titik COD:
                      </span>{" "}
                      {order.shipping_address}
                    </p>
                  </div>

                  <dl
                    className={`space-y-2 text-sm ${
                      showQrisUploadPanel
                        ? "border-t border-subtle pt-3.5"
                        : "border-t border-subtle pt-3.5 md:border-t-0 md:border-l md:pt-0 md:pl-6"
                    }`}
                  >
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Subtotal Produk</dt>
                      <dd className="font-medium text-ink tabular-nums">
                        {formatRupiah(order.subtotal_sell)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Packing 4 Lapis</dt>
                      <dd className="font-medium text-ink tabular-nums">
                        {formatRupiah(order.packing_fee)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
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
                    <div className="flex items-baseline justify-between gap-2 border-t border-subtle pt-3">
                      <dt className="font-semibold text-ink">Total Bayar</dt>
                      <dd className="font-display text-xl font-semibold text-ink">
                        <SlidingRupiah amount={order.total_amount} />
                      </dd>
                    </div>
                  </dl>
                </div>

                {isCodCash && order.status !== "dibatalkan" && (
                  <div className="rounded-xl border border-subtle bg-sand px-4 py-3.5 text-xs leading-relaxed text-muted">
                    <p className="font-semibold text-ink">
                      Pembayaran Tunai di Tempat (COD)
                    </p>
                    <p className="mt-1">
                      Tidak perlu unggah bukti QRIS. Siapkan uang tunai{" "}
                      <strong className="text-ink tabular-nums">
                        {formatRupiah(order.total_amount)}
                      </strong>{" "}
                      saat kurir tiba di alamat tujuan.
                    </p>
                  </div>
                )}
              </div>

              {showQrisUploadPanel && (
                <div className="lg:col-span-7 rounded-xl border border-subtle bg-sand p-5 sm:p-6">
                  <div className="grid gap-6 sm:grid-cols-12 items-start">
                    {/* Left: QRIS Image */}
                    <div className="sm:col-span-5 flex flex-col items-center gap-2.5">
                      <div className="w-full max-w-[230px] rounded-xl border border-subtle bg-white p-2.5">
                        <img
                          src={qrisUrl}
                          alt="QRIS Resmi TOKO ANDREAS CimoFood"
                          width="220"
                          height="295"
                          className="h-auto w-full rounded object-contain"
                        />
                      </div>
                      <a
                        href={qrisUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
                      >
                        Buka / Unduh QRIS
                      </a>
                    </div>

                    {/* Right: Instructions + Dropzone + Upload Preview */}
                    <div className="sm:col-span-7 flex flex-col gap-4">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-forest">
                          Pembayaran QRIS TOKO ANDREAS
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                          {isUnpaid ? (
                            <>
                              Pindai kode QRIS di samping sesuai nominal{" "}
                              <strong className="text-ink tabular-nums">
                                {formatRupiah(order.total_amount)}
                              </strong>
                              , lalu unggah bukti transfer sebelum batas 24 jam
                              berakhir.
                            </>
                          ) : (
                            "Bukti bayar kamu sudah masuk. Kamu masih bisa mengunggah foto pengganti jika diperlukan."
                          )}
                        </p>
                        {paymentInfo?.bank_info && (
                          <p className="mt-2 whitespace-pre-line text-[11px] text-muted">
                            {paymentInfo.bank_info}
                          </p>
                        )}
                      </div>

                      {order.payment_proof_signed_url && (
                        <div className="rounded-lg border border-subtle bg-surface p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-forest">
                              Bukti Bayar Terunggah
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
                            className="max-h-36 w-full rounded bg-canvas object-contain"
                          />
                        </div>
                      )}

                      {uploadMsg && (
                        <div
                          role="status"
                          className="rounded-lg border border-forest bg-surface p-3 text-xs font-medium text-forest"
                        >
                          {uploadMsg}
                        </div>
                      )}
                      {uploadErr && (
                        <div
                          role="alert"
                          className="rounded-lg border border-chili bg-surface p-3 text-xs font-medium text-chili-hover"
                        >
                          {uploadErr}
                        </div>
                      )}

                      <form onSubmit={handleUploadProof} className="space-y-3">
                        <label
                          htmlFor="payment-proof-input"
                          className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-control bg-surface px-4 py-5 text-center transition-colors hover:bg-canvas"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-6 w-6 text-forest"
                            aria-hidden="true"
                          >
                            <path d="M12 16V4" />
                            <path d="m7 9 5-5 5 5" />
                            <path d="M20 16.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5" />
                          </svg>
                          <span className="text-sm font-semibold text-ink">
                            {proofFile
                              ? proofFile.name
                              : order.payment_proof_url
                              ? "Pilih Bukti Bayar Pengganti"
                              : "Unggah Bukti Bayar"}
                          </span>
                          <span className="text-xs text-muted">
                            Format JPG, PNG, atau WebP, maks. 2 MB
                          </span>
                          <input
                            ref={proofInputRef}
                            id="payment-proof-input"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            required
                            onChange={(e) =>
                              setProofFile(e.target.files?.[0] || null)
                            }
                            className="sr-only"
                          />
                        </label>

                        <motion.button
                          type="submit"
                          disabled={uploading || !proofFile}
                          {...getPressProps(
                            reduceMotion,
                            uploading || !proofFile
                          )}
                          className="min-h-11 w-full rounded-full bg-chili px-6 py-2.5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors disabled:opacity-50"
                        >
                          {uploading
                            ? "Mengunggah Bukti..."
                            : order.payment_proof_url
                            ? "Ganti Bukti Pembayaran"
                            : "Kirim Bukti Pembayaran"}
                        </motion.button>
                      </form>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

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
                className="max-h-48 w-full rounded-lg border border-subtle bg-canvas object-contain"
              />
            </section>
          )}
        </motion.div>
      )}
    </div>
  );
}
