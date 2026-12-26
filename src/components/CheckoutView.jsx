"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { toast } from "sonner";
import {
  COURIERS,
  DEFAULT_PRODUCT_IMAGE_URL,
  DEFAULT_QRIS_IMAGE_URL,
  ORDER_STATUS_META,
  PAYMENT_METHODS,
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
} from "@/lib/recent-orders";
import { OrderCountdown } from "./OrderCountdown";
import { OrderProgressTracker } from "./motion/OrderProgressTracker";
import { SlidingRupiah } from "./motion/MotionPrimitives";
import { useAuth } from "./AuthProvider";
import { useCart } from "./CartProvider";

const COURIER_COPY = {
  "COD Area Dekat": {
    title: "COD Area Dekat Purwokerto",
    subline: "Diantar langsung ke titik pertemuan Purwokerto dan sekitarnya.",
  },
  "Luar Kota via Shopee": {
    title: "Luar Kota via Shopee",
    subline: "Dikirim dengan kemasan 4 lapis melalui ekspedisi Shopee.",
  },
};

const PAYMENT_COPY = {
  qris: {
    title: "QRIS TOKO ANDREAS · Batas 24 Jam",
    subline: "Unggah bukti bayar setelah pesanan dibuat.",
  },
  cod_tunai: {
    title: "COD Tunai Purwokerto",
    subline: "Bayar tunai langsung saat paket diterima.",
    disabledSubline: "Tersedia khusus pengantaran COD Purwokerto.",
  },
};

function getToneBadgeClass(tone) {
  if (tone === "green") return "bg-forest text-white";
  if (tone === "forest-soft") {
    return "border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] text-[var(--tint-forest-ink)]";
  }
  if (tone === "ink") return "bg-ink text-canvas";
  if (tone === "red") return "bg-chili text-white";
  return "bg-amber-bg text-white";
}

function RadioDot({ checked, disabled }) {
  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border transition-colors ${
        disabled
          ? "border-subtle bg-canvas"
          : checked
          ? "border-ink bg-surface"
          : "border-control bg-surface"
      }`}
    >
      {checked && !disabled && (
        <span className="h-2.5 w-2.5 rounded-full bg-forest" />
      )}
    </span>
  );
}

export function CheckoutView({ products = [], packingFee, initialUser = null }) {
  const router = useRouter();
  const {
    user,
    loading: authLoading,
    accountOrderSummaries,
    refreshAccountOrders,
    refreshUser,
  } = useAuth();
  const activeUser = authLoading ? initialUser : user;
  const { items, hydrated, subtotal, updateQuantity, clearCart } = useCart();
  const recentOrders = accountOrderSummaries;
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);
  const [listRef] = useAutoAnimate({
    duration: 220,
    easing: "ease-out",
  });

  const [customerName, setCustomerName] = useState(
    initialUser?.fullName || ""
  );
  const [customerWhatsapp, setCustomerWhatsapp] = useState(
    initialUser?.whatsapp || ""
  );
  const [shippingAddress, setShippingAddress] = useState(
    initialUser?.defaultAddress || ""
  );
  const [saveDefaultAddress, setSaveDefaultAddress] = useState(
    !initialUser?.defaultAddress
  );
  const [courier, setCourier] = useState(COURIERS[0].id);
  const [paymentMethod, setPaymentMethod] = useState("qris");
  const [notes, setNotes] = useState("");
  const [referralCode, setReferralCode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdResult, setCreatedResult] = useState(null);

  const [proofFile, setProofFile] = useState(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [proofError, setProofError] = useState("");
  const [proofSuccess, setProofSuccess] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const proofInputRef = useRef(null);

  const liveVariantMap = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      for (const v of p.variants || []) {
        const stockQty =
          v.stock_qty !== undefined && v.stock_qty !== null
            ? Math.max(0, Math.round(Number(v.stock_qty)))
            : v.is_available
            ? 20
            : 0;
        map.set(v.id, {
          stockQty,
          isAvailable: stockQty > 0,
          sellPrice: v.sell_price,
          imageUrl: p.image_url || "",
        });
      }
    }
    return map;
  }, [products]);

  const productImageById = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      if (p?.id && p?.image_url) {
        map.set(p.id, p.image_url);
      }
    }
    return map;
  }, [products]);

  const stockIssues = useMemo(() => {
    const issues = [];
    for (const item of items) {
      const live = liveVariantMap.get(item.variantId);
      if (!live) continue;
      if (live.stockQty <= 0) {
        issues.push(`${item.productName} (${item.sizeLabel}) sedang habis.`);
      } else if (item.quantity > live.stockQty) {
        issues.push(
          `${item.productName} (${item.sizeLabel}) hanya tersisa ${live.stockQty} stok (di keranjang ${item.quantity}).`
        );
      }
    }
    return issues;
  }, [items, liveVariantMap]);

  const totalCount = items.reduce((sum, it) => sum + it.quantity, 0);
  const totalWeightGrams = items.reduce(
    (sum, it) => sum + Number(it.weightGrams || 250) * it.quantity,
    0
  );
  const isOutOfTown = courier === "Luar Kota via Shopee";
  const effectivePaymentMethod = isOutOfTown ? "qris" : paymentMethod;

  const refreshCreatedOrder = useCallback(async () => {
    const ord = createdResult?.order;
    if (!ord?.order_code || !ord?.customer_whatsapp) return;
    try {
      const res = await fetch(
        `/api/orders/track?code=${encodeURIComponent(
          ord.order_code
        )}&wa=${encodeURIComponent(ord.customer_whatsapp)}`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data?.order) {
        setCreatedResult((prev) => ({ ...prev, order: data.order }));
        if (activeUser?.id) {
          refreshAccountOrders(activeUser, { notifyOnChange: true });
        }
      }
    } catch {
      // Abaikan refresh sementara
    }
  }, [createdResult, activeUser, refreshAccountOrders]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting || items.length === 0 || stockIssues.length > 0) return;

    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerWhatsapp,
          shippingAddress,
          courier,
          paymentMethod: effectivePaymentMethod,
          notes: notes.trim(),
          referralCode,
          saveDefaultAddress,
          items: items.map((it) => ({
            variantId: it.variantId,
            quantity: it.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (res.status === 401) {
        toast.error("Sesi akun berakhir. Silakan masuk kembali.");
        router.push("/masuk?next=/checkout");
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || "Gagal membuat pesanan.");
      }

      const method = data.order.payment_method || effectivePaymentMethod;
      if (activeUser?.id) {
        await refreshAccountOrders(activeUser, { notifyOnChange: false });
        if (saveDefaultAddress) {
          refreshUser();
        }
      }
      setCreatedResult(data);
      clearCart(true);

      if (method === "cod_tunai") {
        pushOrderNotification({
          userId: activeUser?.id,
          orderCode: data.order.order_code,
          customerWhatsapp: data.order.customer_whatsapp,
          status: data.order.status,
          type: "packing",
          title: `Pesanan COD ${data.order.order_code} sedang dikemas`,
          message:
            "Stok diamankan. Tim CimoFood segera mengemas 4 lapis dan menyiapkan foto bukti packing.",
          dedupeKey: `order:${data.order.order_code}:created:cod`,
        });
        toast.success(`Pesanan COD ${data.order.order_code} dikonfirmasi`, {
          description:
            "Pesanan langsung masuk tahap Sedang Dikemas 4 lapis. Siapkan pembayaran tunai saat paket tiba.",
        });
      } else {
        pushOrderNotification({
          userId: activeUser?.id,
          orderCode: data.order.order_code,
          customerWhatsapp: data.order.customer_whatsapp,
          status: data.order.status,
          type: "unpaid",
          title: `Pesanan ${data.order.order_code} menunggu QRIS`,
          message:
            "Scan QRIS TOKO ANDREAS dan unggah bukti bayar dalam 24 jam agar langsung dikemas 4 lapis.",
          dedupeKey: `order:${data.order.order_code}:created:qris`,
        });
        toast.warning(
          `Pesanan ${data.order.order_code} menunggu pembayaran QRIS`,
          {
            description:
              "Scan QRIS TOKO ANDREAS dan unggah bukti bayar dalam 24 jam agar pesanan tidak otomatis batal.",
          }
        );
      }
      broadcastOrderUpdate({
        orderCode: data.order.order_code,
        status: data.order.status,
      });
    } catch (err) {
      setError(err.message);
      toast.error(err.message || "Gagal membuat pesanan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyCode(orderCode) {
    try {
      await navigator.clipboard.writeText(orderCode);
      setCopiedCode(true);
      toast.success(`Kode ${orderCode} tersalin`);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      toast.error("Gagal menyalin kode pesanan.");
    }
  }

  async function handleUploadProof(e) {
    e.preventDefault();
    if (!proofFile || !createdResult?.order || uploadingProof) return;

    setProofError("");
    setProofSuccess("");
    setUploadingProof(true);

    try {
      const formData = new FormData();
      formData.append("orderCode", createdResult.order.order_code);
      formData.append("whatsapp", createdResult.order.customer_whatsapp);
      formData.append("proof", proofFile);

      const res = await fetch("/api/orders/proof", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengunggah bukti pembayaran.");
      }

      setCreatedResult((prev) => ({ ...prev, order: data.order }));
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
      setProofSuccess(
        "Bukti pembayaran QRIS diterima. Status pesanan kini pindah ke Menunggu Verifikasi Pembayaran."
      );
      toast.success("Bukti bayar terkirim (Menunggu Verifikasi)", {
        description:
          "Status tidak lagi di Belum Bayar. Admin akan mengecek bukti lalu memulai pengemasan 4 lapis.",
      });
    } catch (err) {
      setProofError(err.message);
      toast.error(err.message || "Gagal mengunggah bukti pembayaran.");
    } finally {
      setUploadingProof(false);
    }
  }

  async function handleBuyerCancel() {
    if (!createdResult?.order || cancelling) return;
    setCancelling(true);
    setProofError("");
    try {
      const res = await fetch("/api/orders/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderCode: createdResult.order.order_code,
          whatsapp: createdResult.order.customer_whatsapp,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal membatalkan pesanan.");
      }
      setCreatedResult((prev) => ({ ...prev, order: data.order }));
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
      setProofError(err.message);
      toast.error(err.message || "Gagal membatalkan pesanan.");
    } finally {
      setCancelling(false);
    }
  }

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/masuk?next=/checkout");
    }
  }, [authLoading, user, router]);

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-muted">
        Mengalihkan ke halaman masuk...
      </div>
    );
  }

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-muted">
        Memuat keranjang belanja...
      </div>
    );
  }

  if (createdResult?.order) {
    const { order, paymentInfo } = createdResult;
    const qrisUrl = paymentInfo?.qris_image_url || DEFAULT_QRIS_IMAGE_URL;
    const trackUrl = `/cek-pesanan?code=${encodeURIComponent(
      order.order_code
    )}&wa=${encodeURIComponent(order.customer_whatsapp)}`;
    const orderOutOfTown = order.courier === "Luar Kota via Shopee";
    const isCodCash = order.payment_method === "cod_tunai";
    const isUnpaid = isUnpaidOrderStatus(order.status) && !isCodCash;
    const isVerifying = order.status === "verifikasi_bayar";
    const isCanceled = order.status === "dibatalkan";
    const showQrisSection =
      !isCodCash && !isCanceled && (isUnpaid || isVerifying);
    const statusMeta = ORDER_STATUS_META[order.status] || {
      label: order.status,
      shortLabel: order.status,
      tone: "amber",
    };

    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={TRANSITION.reveal}
          className="rounded-2xl border border-subtle bg-surface p-5 sm:p-8 space-y-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-subtle pb-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-medium text-muted">
                  Kode Pesanan
                </span>
                <span
                  className={`inline-flex rounded-full px-3 py-0.5 text-xs font-semibold ${getToneBadgeClass(
                    statusMeta.tone
                  )}`}
                >
                  {statusMeta.label}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink tabular-nums sm:text-3xl">
                  {order.order_code}
                </h1>
                <motion.button
                  type="button"
                  onClick={() => handleCopyCode(order.order_code)}
                  {...pressProps}
                  className="min-h-9 shrink-0 rounded-full border border-subtle bg-canvas px-3.5 text-xs font-semibold text-ink hover:border-control hover:bg-sand transition-colors"
                >
                  {copiedCode ? "Tersalin" : "Salin Kode"}
                </motion.button>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Simpan kode ini untuk memantau kemasan 4 lapis, unggah bukti
                QRIS, atau melihat resi di halaman Cek Pesanan.
              </p>
            </div>
          </div>

          <OrderProgressTracker
            status={order.status}
            isOutOfTown={orderOutOfTown}
            isCodCash={isCodCash}
            cancelReason={order.cancel_reason}
          />

          {isUnpaid && (
            <div className="space-y-3">
              <OrderCountdown
                expiresAt={order.payment_expires_at}
                createdAt={order.created_at}
                onExpired={refreshCreatedOrder}
              />
              <div
                role="alert"
                className="rounded-xl border border-chili/35 bg-[var(--tint-chili-soft)] px-4 py-3.5 text-xs leading-relaxed text-ink sm:text-sm"
              >
                <p className="font-semibold text-chili-hover">
                  Langkah berikutnya: Pindai QRIS dan unggah bukti pembayaran
                </p>
                <p className="mt-1 text-muted">
                  Begitu bukti transfer QRIS TOKO ANDREAS terkirim, status
                  otomatis berpindah ke{" "}
                  <strong className="text-ink">Menunggu Verifikasi</strong>.
                </p>
              </div>
            </div>
          )}

          {isVerifying && (
            <div
              role="status"
              className="rounded-xl border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-4 py-3.5 text-xs leading-relaxed text-ink sm:text-sm"
            >
              <p className="font-semibold text-[var(--tint-forest-ink)]">
                Bukti pembayaran terkirim, menunggu verifikasi admin
              </p>
              <p className="mt-1 text-muted">
                Pesanan kamu sudah keluar dari status Belum Bayar. Admin akan
                mengecek bukti QRIS sebelum memulai pengemasan 4 lapis.
              </p>
            </div>
          )}

          {isCodCash && !isCanceled && (
            <div
              role="status"
              className="rounded-xl border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-4 py-3.5 text-xs leading-relaxed text-ink sm:text-sm"
            >
              <p className="font-semibold text-[var(--tint-forest-ink)]">
                Pesanan COD dikonfirmasi dan langsung masuk tahap dikemas
              </p>
              <p className="mt-1 text-muted">
                Siapkan uang tunai{" "}
                <strong className="text-ink tabular-nums">
                  {formatRupiah(order.total_amount)}
                </strong>{" "}
                saat kurir mengantar ke titik COD. Foto bukti packing 4 lapis
                akan diunggah sebelum paket dikirim.
              </p>
            </div>
          )}

          <div
            className={`grid gap-6 pt-2 border-t border-subtle items-start ${
              showQrisSection ? "lg:grid-cols-12" : ""
            }`}
          >
            <div
              className={`${
                showQrisSection ? "lg:col-span-5" : ""
              } rounded-xl border border-subtle bg-canvas p-5 space-y-4`}
            >
              <h2 className="font-display text-lg font-semibold text-ink">
                Rincian Pesanan
              </h2>

              <dl className="space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Penerima</dt>
                  <dd className="font-medium text-ink text-right">
                    {order.customer_name} ({order.customer_whatsapp})
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Pengantaran</dt>
                  <dd className="font-medium text-ink text-right">
                    {getCourierLabel(order.courier)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Pembayaran</dt>
                  <dd className="font-medium text-forest text-right">
                    {getPaymentMethodLabel(order.payment_method)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted shrink-0">Alamat</dt>
                  <dd className="text-ink text-right max-w-xs">
                    {order.shipping_address}
                  </dd>
                </div>
              </dl>

              <div className="border-t border-subtle pt-3.5 space-y-2 text-xs sm:text-sm">
                {(order.items || []).map((it, idx) => (
                  <div
                    key={it.variant_id || idx}
                    className="flex justify-between gap-3"
                  >
                    <span className="text-ink">
                      {it.product_name} {it.size_label} ({it.quantity}x)
                    </span>
                    <span className="font-medium text-ink tabular-nums shrink-0">
                      {formatRupiah(it.unit_sell_price * it.quantity)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between gap-3 text-muted">
                  <span>Packing 4 Lapis</span>
                  <span className="font-medium text-ink tabular-nums">
                    {formatRupiah(order.packing_fee ?? packingFee)}
                  </span>
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-2 border-t border-subtle pt-3.5">
                <span className="text-sm font-semibold text-ink">
                  Total Bayar
                </span>
                <span className="font-display text-xl font-semibold text-ink">
                  <SlidingRupiah amount={order.total_amount} />
                </span>
              </div>
            </div>

            {showQrisSection && (
              <div className="lg:col-span-7 rounded-xl border border-subtle bg-sand p-5 sm:p-6">
                <div className="grid gap-5 sm:grid-cols-12 items-start">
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
                      Buka / Unduh Gambar QRIS
                    </a>
                  </div>

                  <div className="sm:col-span-7 flex flex-col gap-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-forest">
                        Pembayaran QRIS TOKO ANDREAS
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                        Pindai QRIS di samping sesuai nominal{" "}
                        <strong className="text-ink tabular-nums">
                          {formatRupiah(order.total_amount)}
                        </strong>
                        , lalu unggah bukti transfer sebelum batas 24 jam
                        berakhir.
                      </p>
                      {paymentInfo?.bank_info && (
                        <p className="mt-2 whitespace-pre-line text-[11px] text-muted">
                          {paymentInfo.bank_info}
                        </p>
                      )}
                    </div>

                    {order.payment_proof_signed_url && (
                      <div className="rounded-lg border border-subtle bg-surface p-3 space-y-2">
                        <p className="text-xs font-semibold text-forest">
                          Bukti Pembayaran Terunggah
                        </p>
                        <img
                          src={order.payment_proof_signed_url}
                          alt={`Bukti bayar ${order.order_code}`}
                          width="320"
                          height="240"
                          className="max-h-36 w-full rounded bg-canvas object-contain"
                        />
                      </div>
                    )}

                    {proofSuccess && (
                      <p
                        role="status"
                        className="rounded-lg border border-forest bg-surface p-3 text-xs font-medium text-forest"
                      >
                        {proofSuccess}
                      </p>
                    )}
                    {proofError && (
                      <p
                        role="alert"
                        className="rounded-lg border border-chili bg-surface p-3 text-xs font-medium text-chili-hover"
                      >
                        {proofError}
                      </p>
                    )}

                    <form onSubmit={handleUploadProof} className="space-y-3">
                      <label
                        htmlFor="checkout-proof-file"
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
                            : order.payment_proof_signed_url
                            ? "Pilih Foto Bukti Bayar Baru"
                            : "Unggah Bukti Bayar"}
                        </span>
                        <span className="text-xs text-muted">
                          Format JPG, PNG, atau WebP, maks. 2 MB
                        </span>
                        <input
                          ref={proofInputRef}
                          id="checkout-proof-file"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) =>
                            setProofFile(e.target.files?.[0] || null)
                          }
                          className="sr-only"
                        />
                      </label>

                      <motion.button
                        type="submit"
                        disabled={!proofFile || uploadingProof}
                        {...getPressProps(
                          reduceMotion,
                          !proofFile || uploadingProof
                        )}
                        className="min-h-11 w-full rounded-full bg-chili px-5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors disabled:opacity-50"
                      >
                        {uploadingProof
                          ? "Mengunggah Bukti..."
                          : order.payment_proof_signed_url
                          ? "Perbarui Bukti Pembayaran"
                          : "Kirim Bukti Pembayaran"}
                      </motion.button>
                    </form>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-5">
            <div className="flex flex-wrap gap-3">
              <Link
                href={trackUrl}
                className="min-h-11 inline-flex items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-canvas hover:opacity-90 transition-opacity"
              >
                Pantau di Cek Pesanan
              </Link>
              <Link
                href="/katalog"
                className="min-h-11 inline-flex items-center justify-center rounded-full border border-subtle bg-canvas px-5 py-2.5 text-sm font-semibold text-ink hover:border-control hover:bg-sand transition-colors"
              >
                Kembali ke Katalog
              </Link>
            </div>

            {isUnpaid && (
              <div className="flex flex-wrap items-center gap-2">
                {confirmCancel ? (
                  <>
                    <span className="text-xs font-semibold text-chili-hover">
                      Batalkan pesanan ini?
                    </span>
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
                      className="min-h-10 rounded-full border border-subtle bg-canvas px-3.5 text-xs font-semibold text-ink hover:bg-sand"
                    >
                      Tidak
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(true)}
                    className="min-h-10 rounded-full border border-chili/40 bg-canvas px-4 text-xs font-semibold text-chili-hover hover:bg-[var(--tint-chili-soft)] transition-colors"
                  >
                    Batalkan Pesanan
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  if (items.length === 0) {
    const activeOrders = recentOrders.filter(
      (item) => !["selesai", "dibatalkan"].includes(item.status)
    );
    const latestActive =
      activeOrders.find(
        (item) =>
          isUnpaidOrderStatus(item.status) && item.paymentMethod !== "cod_tunai"
      ) ||
      activeOrders[0] ||
      null;
    const latestMeta = latestActive
      ? ORDER_STATUS_META[latestActive.status] || {
          shortLabel: latestActive.status,
          tone: "amber",
        }
      : null;

    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
        {latestActive && latestMeta && (
          <div className="rounded-2xl border border-subtle bg-surface p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getToneBadgeClass(
                  latestMeta.tone
                )}`}
              >
                {latestMeta.shortLabel}
              </span>
              {isUnpaidOrderStatus(latestActive.status) &&
                latestActive.paymentMethod !== "cod_tunai" && (
                  <OrderCountdown
                    expiresAt={latestActive.paymentExpiresAt}
                    createdAt={latestActive.createdAt}
                    compact
                  />
                )}
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink tabular-nums">
                {latestActive.orderCode}
              </h2>
              <p className="mt-1 text-sm text-muted tabular-nums">
                {getCourierLabel(latestActive.courier)} ·{" "}
                {getPaymentMethodLabel(latestActive.paymentMethod)} ·{" "}
                <span className="font-semibold text-ink">
                  {formatRupiah(latestActive.totalAmount)}
                </span>
              </p>
            </div>
            <p className="text-xs leading-relaxed text-muted sm:text-sm">
              {latestMeta.buyerNotice ||
                "Kamu punya pesanan yang masih aktif. Buka halaman Cek Pesanan untuk melanjutkan pembayaran QRIS atau memantau pengemasan 4 lapis."}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href={`/cek-pesanan?code=${encodeURIComponent(
                  latestActive.orderCode
                )}&wa=${encodeURIComponent(latestActive.customerWhatsapp)}`}
                className="min-h-11 inline-flex items-center justify-center rounded-full bg-forest px-6 text-sm font-semibold text-white hover:opacity-95 transition-opacity"
              >
                {isUnpaidOrderStatus(latestActive.status) &&
                latestActive.paymentMethod !== "cod_tunai"
                  ? "Bayar QRIS & Kirim Bukti"
                  : "Pantau Status Pesanan"}
              </Link>
              <Link
                href="/katalog"
                className="min-h-11 inline-flex items-center justify-center rounded-full border border-subtle bg-canvas px-5 text-sm font-semibold text-ink hover:bg-sand transition-colors"
              >
                Belanja Lagi
              </Link>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-subtle bg-surface p-8 text-center">
          <h1 className="font-display text-2xl font-semibold text-ink">
            Keranjang Belanja Kosong
          </h1>
          <p className="mt-2 text-sm text-muted">
            Pilih varian rasa dan ukuran Cimoring di katalog untuk memulai
            pemesanan.
          </p>
          <Link
            href="/katalog"
            className="mt-5 inline-flex min-h-11 items-center rounded-full bg-chili px-6 text-sm font-semibold text-white hover:bg-chili-hover transition-colors"
          >
            Pilih Produk di Katalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-subtle pb-6 mb-8 sm:mb-10">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
            Checkout Pesanan
          </h1>
          {activeUser && (
            <p className="mt-1.5 text-xs text-muted">
              Masuk sebagai{" "}
              <Link
                href="/akun"
                className="font-medium text-ink underline-offset-2 hover:underline"
              >
                {activeUser.email}
              </Link>
            </p>
          )}
        </div>

        <Link
          href="/katalog"
          className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted hover:text-ink transition-colors"
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="M10.5 3.5 6 8l4.5 4.5" />
          </svg>
          <span>Kembali ke Katalog</span>
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid gap-10 lg:grid-cols-12 lg:gap-12 lg:items-start"
      >
        {/* Left column (7 cols): directly on bg-canvas separated by subtle hairlines */}
        <div className="lg:col-span-7 flex flex-col">
          {error && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-chili bg-[var(--tint-chili-soft)] px-4 py-3.5 text-sm font-medium text-chili-hover"
            >
              {error}
            </div>
          )}

          {/* 1. Penerima & Alamat */}
          <section className="pb-9 space-y-5">
            <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">
              1. Penerima &amp; Alamat
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="customer-name"
                  className="block text-xs font-medium text-muted"
                >
                  Nama Lengkap
                </label>
                <input
                  id="customer-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama lengkap penerima"
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-subtle bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="customer-wa"
                  className="block text-xs font-medium text-muted"
                >
                  Nomor HP / WhatsApp
                </label>
                <input
                  id="customer-wa"
                  type="tel"
                  required
                  value={customerWhatsapp}
                  onChange={(e) => setCustomerWhatsapp(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-subtle bg-surface px-4 py-2.5 text-sm text-ink tabular-nums placeholder:text-muted focus:border-ink focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="shipping-address"
                className="block text-xs font-medium text-muted"
              >
                {isOutOfTown
                  ? "Alamat Lengkap Pengiriman"
                  : "Alamat Lengkap / Titik COD"}
              </label>
              <textarea
                id="shipping-address"
                rows={3}
                required
                minLength={5}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder={
                  isOutOfTown
                    ? "Nama jalan, nomor rumah, kecamatan, kota/kabupaten, kode pos"
                    : "Contoh: Gerbang utama UMP Dukuhwaluh, Purwokerto"
                }
                className="mt-1.5 w-full rounded-lg border border-subtle bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none transition-colors"
              />
            </div>

            {activeUser && (
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-muted hover:text-ink transition-colors">
                <input
                  type="checkbox"
                  checked={saveDefaultAddress}
                  onChange={(e) => setSaveDefaultAddress(e.target.checked)}
                  className="h-4 w-4 rounded border-control accent-forest"
                />
                <span>Simpan sebagai alamat default</span>
              </label>
            )}
          </section>

          {/* 2. Pengantaran */}
          <section className="border-t border-subtle pt-8 pb-9 space-y-4">
            <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">
              2. Pengantaran
            </h2>

            <fieldset className="space-y-3">
              <legend className="sr-only">Pilih metode pengantaran</legend>
              {COURIERS.map((option) => {
                const selected = courier === option.id;
                const copy = COURIER_COPY[option.id] || {
                  title: option.label,
                  subline: option.description,
                };
                return (
                  <label
                    key={option.id}
                    className={`flex cursor-pointer items-start gap-3.5 rounded-xl border px-4 py-4 transition-colors focus-within:ring-2 focus-within:ring-forest/40 ${
                      selected
                        ? "border-ink bg-surface"
                        : "border-subtle bg-canvas hover:border-control hover:bg-surface/60"
                    }`}
                  >
                    <input
                      type="radio"
                      name="courier"
                      value={option.id}
                      checked={selected}
                      onChange={() => {
                        setCourier(option.id);
                        if (option.id === "Luar Kota via Shopee") {
                          setPaymentMethod("qris");
                        }
                      }}
                      className="sr-only"
                    />
                    <RadioDot checked={selected} disabled={false} />
                    <div className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">
                        {copy.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {copy.subline}
                      </span>
                    </div>
                  </label>
                );
              })}
            </fieldset>
          </section>

          {/* 3. Pembayaran */}
          <section className="border-t border-subtle pt-8 pb-9 space-y-4">
            <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">
              3. Pembayaran
            </h2>

            <fieldset className="space-y-3">
              <legend className="sr-only">Pilih metode pembayaran</legend>
              {PAYMENT_METHODS.map((method) => {
                const disabled = method.id === "cod_tunai" && isOutOfTown;
                const selected = effectivePaymentMethod === method.id;
                const copy = PAYMENT_COPY[method.id] || {
                  title: method.label,
                  subline: method.description,
                };
                return (
                  <label
                    key={method.id}
                    className={`flex items-start gap-3.5 rounded-xl border px-4 py-4 transition-colors focus-within:ring-2 focus-within:ring-forest/40 ${
                      disabled
                        ? "cursor-not-allowed border-subtle bg-canvas/50 opacity-50"
                        : selected
                        ? "cursor-pointer border-ink bg-surface"
                        : "cursor-pointer border-subtle bg-canvas hover:border-control hover:bg-surface/60"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      disabled={disabled}
                      checked={selected}
                      onChange={() => setPaymentMethod(method.id)}
                      className="sr-only"
                    />
                    <RadioDot checked={selected} disabled={disabled} />
                    <div className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">
                        {copy.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {disabled && copy.disabledSubline
                          ? copy.disabledSubline
                          : copy.subline}
                      </span>
                    </div>
                  </label>
                );
              })}
            </fieldset>
          </section>

          {/* Catatan & Kode Referral */}
          <section className="border-t border-subtle pt-8 space-y-4">
            <h2 className="font-display text-lg font-semibold text-ink">
              Catatan &amp; Kode Referral
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="order-notes"
                  className="block text-xs font-medium text-muted"
                >
                  Catatan Pesanan (opsional)
                </label>
                <input
                  id="order-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isOutOfTown
                      ? "Contoh: pilih rasa hampers"
                      : "Contoh: antar sore setelah 16.00 WIB"
                  }
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-subtle bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="referral-code"
                  className="block text-xs font-medium text-muted"
                >
                  Kode Referral / Mitra (opsional)
                </label>
                <input
                  id="referral-code"
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                  placeholder="Kosongkan jika beli langsung"
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-subtle bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none transition-colors"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right column (5 cols): Sticky Warm Sand Summary Panel */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl border border-subtle bg-sand p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-2 border-b border-subtle pb-4">
            <h2 className="font-display text-xl font-semibold text-ink">
              Ringkasan Pesanan
            </h2>
            <span className="text-xs font-medium text-muted tabular-nums">
              {totalCount} Item · {(totalWeightGrams / 1000).toFixed(2)} kg
            </span>
          </div>

          <ul ref={listRef} className="space-y-4">
            {items.map((item) => {
              const live = liveVariantMap.get(item.variantId);
              const liveStock = live ? live.stockQty : item.stockQty;
              const hasLiveCap = typeof liveStock === "number";
              const exceedsStock = hasLiveCap && item.quantity > liveStock;
              const atMaxStock = hasLiveCap && item.quantity >= liveStock;
              const thumbSrc =
                item.imageUrl ||
                live?.imageUrl ||
                productImageById.get(item.productId) ||
                DEFAULT_PRODUCT_IMAGE_URL;

              return (
                <li
                  key={item.variantId}
                  className={`flex items-center justify-between gap-3 ${
                    exceedsStock
                      ? "rounded-xl border border-chili bg-[var(--tint-chili-soft)] p-2.5"
                      : ""
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={thumbSrc}
                      alt={item.productName}
                      width="56"
                      height="56"
                      className="h-14 w-14 shrink-0 rounded-lg border border-subtle bg-surface object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {item.productName}
                      </p>
                      <p className="text-xs text-muted tabular-nums">
                        {item.sizeLabel} ·{" "}
                        <span className="font-medium text-ink">
                          {formatRupiah(item.sellPrice * item.quantity)}
                        </span>
                      </p>
                      {hasLiveCap && (exceedsStock || liveStock <= 5) && (
                        <p
                          className={`mt-0.5 text-[11px] font-semibold tabular-nums ${
                            liveStock <= 0 || exceedsStock
                              ? "text-chili-hover"
                              : "text-forest"
                          }`}
                        >
                          {liveStock <= 0
                            ? "Stok habis"
                            : `Sisa stok ${liveStock}`}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="inline-flex shrink-0 items-center rounded-full border border-subtle bg-surface p-0.5">
                    <motion.button
                      type="button"
                      onClick={() =>
                        updateQuantity(
                          item.variantId,
                          item.quantity - 1,
                          hasLiveCap ? liveStock : undefined
                        )
                      }
                      aria-label={`Kurangi ${item.productName}`}
                      {...pressProps}
                      className="grid h-8 w-8 place-items-center rounded-full text-sm font-medium text-muted hover:bg-sand hover:text-ink transition-colors"
                    >
                      -
                    </motion.button>
                    <span className="min-w-6 text-center text-xs font-semibold text-ink tabular-nums">
                      {item.quantity}
                    </span>
                    <motion.button
                      type="button"
                      disabled={atMaxStock}
                      onClick={() =>
                        updateQuantity(
                          item.variantId,
                          item.quantity + 1,
                          hasLiveCap ? liveStock : undefined
                        )
                      }
                      aria-label={`Tambah ${item.productName}`}
                      {...getPressProps(reduceMotion, atMaxStock)}
                      className="grid h-8 w-8 place-items-center rounded-full text-sm font-medium text-muted hover:bg-sand hover:text-ink transition-colors disabled:opacity-35"
                    >
                      +
                    </motion.button>
                  </div>
                </li>
              );
            })}
          </ul>

          {stockIssues.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-chili bg-[var(--tint-chili-soft)] p-3.5 space-y-1 text-xs text-ink"
            >
              <p className="font-semibold text-chili-hover">
                Jumlah melebihi sisa stok terbaru:
              </p>
              <ul className="list-disc pl-4 space-y-0.5">
                {stockIssues.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            </div>
          )}

          <dl className="space-y-2.5 border-t border-subtle pt-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-medium text-ink">
                <SlidingRupiah amount={subtotal} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted">Biaya Packing 4 Lapis</dt>
              <dd className="font-medium text-ink tabular-nums">
                {formatRupiah(packingFee)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2 border-t border-subtle pt-3.5">
              <dt className="text-sm font-semibold text-ink">Total Bayar</dt>
              <dd className="font-display text-xl font-semibold text-ink">
                <SlidingRupiah amount={subtotal + packingFee} />
              </dd>
            </div>
          </dl>

          <div className="space-y-3 pt-1">
            <motion.button
              type="submit"
              disabled={submitting || stockIssues.length > 0}
              {...getPressProps(
                reduceMotion,
                submitting || stockIssues.length > 0
              )}
              className="min-h-12 w-full rounded-full bg-chili px-6 py-3 text-sm font-semibold text-white hover:bg-chili-hover transition-colors disabled:opacity-50"
            >
              {submitting
                ? "Memproses Pesanan..."
                : "Buat Pesanan & Kunci Stok"}
            </motion.button>

            <p className="text-center text-xs leading-relaxed text-muted">
              {effectivePaymentMethod === "cod_tunai"
                ? "COD tunai langsung masuk tahap pengemasan 4 lapis."
                : "Stok dikunci otomatis dengan batas bayar QRIS 24 jam."}
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
