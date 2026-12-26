"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { toast } from "sonner";
import {
  COURIERS,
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
  pushOrderNotification,
  upsertRecentOrder,
} from "@/lib/recent-orders";
import { OrderCountdown } from "./OrderCountdown";
import { OrderProgressTracker } from "./motion/OrderProgressTracker";
import { SlidingRupiah } from "./motion/MotionPrimitives";
import { useAuth } from "./AuthProvider";
import { useCart } from "./CartProvider";

function getToneBadgeClass(tone) {
  if (tone === "green") return "bg-forest text-white";
  if (tone === "forest-soft") {
    return "border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] text-[var(--tint-forest-ink)]";
  }
  if (tone === "ink") return "bg-ink text-canvas";
  if (tone === "red") return "bg-chili text-white";
  return "bg-amber-bg text-white";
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
        });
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
        upsertRecentOrder(data.order, data.order.payment_method, {
          preserveOrder: true,
        });
      }
    } catch {
      // Abaikan refresh sementara
    }
  }, [createdResult]);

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
      upsertRecentOrder(data.order, method);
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
          orderCode: data.order.order_code,
          customerWhatsapp: data.order.customer_whatsapp,
          status: data.order.status,
          title: `Pesanan COD ${data.order.order_code} sedang dikemas`,
          message:
            "Stok diamankan. Tim CimoFood segera mengemas 4 lapis dan menyiapkan foto bukti packing.",
        });
        toast.success(`Pesanan COD ${data.order.order_code} dikonfirmasi`, {
          description:
            "Pesanan langsung masuk tahap Sedang Dikemas 4 lapis. Siapkan pembayaran tunai saat paket tiba.",
        });
      } else {
        toast.warning(`Pesanan ${data.order.order_code} menunggu pembayaran QRIS`, {
          description:
            "Scan QRIS TOKO ANDREAS dan unggah bukti bayar dalam 24 jam agar pesanan tidak otomatis batal.",
        });
      }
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
      upsertRecentOrder(data.order, "qris", {
        preserveOrder: true,
        notifyOnChange: true,
      });
      if (activeUser?.id) {
        refreshAccountOrders(activeUser, { notifyOnChange: false });
      }
      setProofFile(null);
      if (proofInputRef.current) proofInputRef.current.value = "";
      setProofSuccess(
        "Bukti pembayaran QRIS diterima! Status pesanan kini pindah ke Menunggu Verifikasi Pembayaran."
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
    const statusMeta = ORDER_STATUS_META[order.status] || {
      label: order.status,
      shortLabel: order.status,
      tone: "amber",
    };

    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={TRANSITION.reveal}
          className="rounded-2xl border border-subtle bg-surface p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-subtle pb-5">
            <div>
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getToneBadgeClass(
                  statusMeta.tone
                )}`}
              >
                {statusMeta.label}
              </span>
              <h1 className="mt-3 font-display text-3xl font-bold text-ink">
                Kode Pesanan:{" "}
                <span className="tabular-nums">{order.order_code}</span>
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Simpan kode pesanan ini untuk memantau status, melihat foto
                bukti packing 4 lapis, atau mengecek resi di halaman Cek Pesanan.
              </p>
            </div>
            <motion.button
              type="button"
              onClick={() => handleCopyCode(order.order_code)}
              {...pressProps}
              className="min-h-11 shrink-0 rounded-md border border-control bg-canvas px-4 text-xs font-semibold text-ink hover:bg-sand transition-colors"
            >
              {copiedCode ? "Kode Tersalin" : "Salin Kode"}
            </motion.button>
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
                className="rounded-xl border border-chili/45 bg-[var(--tint-chili-soft)] p-4 text-xs leading-relaxed text-ink sm:text-sm"
              >
                <p className="font-bold text-chili-hover">
                  Langkah Wajib: Scan QRIS &amp; Kirim Bukti Pembayaran
                </p>
                <p className="mt-1 text-muted">
                  Pesanan baru akan diproses setelah kamu mengunggah foto bukti
                  transfer QRIS TOKO ANDREAS pada formulir di bawah ini. Begitu
                  bukti terkirim, status otomatis berpindah ke{" "}
                  <strong className="text-ink">Menunggu Verifikasi</strong>.
                </p>
              </div>
            </div>
          )}

          {isVerifying && (
            <div
              role="status"
              className="rounded-xl border border-forest bg-[var(--tint-forest-soft)] p-4 text-xs leading-relaxed text-ink sm:text-sm"
            >
              <p className="font-bold text-[var(--tint-forest-ink)]">
                Bukti Pembayaran Terkirim, Menunggu Verifikasi Admin
              </p>
              <p className="mt-1 text-muted">
                Pesanan kamu sudah keluar dari status Belum Bayar. Admin sedang
                mengecek bukti QRIS sebelum memulai pengemasan 4 lapis. Kamu
                akan menerima notifikasi otomatis di website saat pesanan mulai
                dikemas atau dikirim.
              </p>
            </div>
          )}

          {isCodCash && !isCanceled && (
            <div
              role="status"
              className="rounded-xl border border-forest bg-[var(--tint-forest-soft)] p-4 text-xs leading-relaxed text-ink sm:text-sm"
            >
              <p className="font-bold text-[var(--tint-forest-ink)]">
                Pesanan COD Dikonfirmasi &amp; Langsung Masuk Tahap Dikemas
              </p>
              <p className="mt-1 text-muted">
                Kamu memilih <strong>Bayar Tunai di Tempat (COD)</strong>, jadi
                tidak perlu unggah bukti QRIS. Siapkan uang tunai sebesar{" "}
                <strong className="text-ink tabular-nums">
                  {formatRupiah(order.total_amount)}
                </strong>{" "}
                saat kurir mengantar ke titik COD. Admin akan mengunggah Foto
                Bukti Packing 4 Lapis sebelum mengirim paketmu.
              </p>
            </div>
          )}

          <div className="rounded-xl border border-subtle bg-canvas p-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted">Penerima</span>
              <span className="font-semibold text-ink text-right">
                {order.customer_name} ({order.customer_whatsapp})
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted">Pengantaran</span>
              <span className="font-semibold text-ink text-right">
                {getCourierLabel(order.courier)}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted">Metode Pembayaran</span>
              <span className="font-semibold text-forest text-right">
                {getPaymentMethodLabel(order.payment_method)}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted">Alamat / Titik COD</span>
              <span className="font-medium text-ink text-right max-w-md">
                {order.shipping_address}
              </span>
            </div>
            <div className="border-t border-subtle pt-2.5 space-y-1.5">
              {(order.items || []).map((it, idx) => (
                <div
                  key={it.variant_id || idx}
                  className="flex justify-between gap-2 text-xs text-muted"
                >
                  <span>
                    {it.product_name} ({it.size_label}) x{it.quantity}
                  </span>
                  <span className="font-medium text-ink tabular-nums">
                    {formatRupiah(it.unit_sell_price * it.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-between gap-2 border-t border-subtle pt-2.5">
              <span className="font-semibold text-ink">
                Total Tagihan (termasuk Packing 4 Lapis)
              </span>
              <span className="font-bold text-ink">
                <SlidingRupiah amount={order.total_amount} />
              </span>
            </div>
          </div>

          {!isCodCash && !isCanceled && (isUnpaid || isVerifying) && (
            <div className="rounded-xl border border-subtle bg-sand p-5 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Pembayaran QRIS TOKO ANDREAS
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Scan kode QRIS di bawah sesuai total tagihan{" "}
                  <strong className="text-ink tabular-nums">
                    {formatRupiah(order.total_amount)}
                  </strong>
                  , lalu kirim screenshot atau foto bukti pembayaran langsung di
                  formulir ini.
                </p>
              </div>

              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="inline-block w-fit rounded-xl border border-subtle bg-white p-2.5">
                  <img
                    src={qrisUrl}
                    alt="QRIS Resmi TOKO ANDREAS CimoFood"
                    width="220"
                    height="295"
                    className="h-auto w-48 max-w-full rounded object-contain"
                  />
                </div>
                <div className="flex-1 space-y-3 text-xs text-muted">
                  <p className="whitespace-pre-line text-ink">
                    {paymentInfo?.bank_info ||
                      "QRIS Resmi TOKO ANDREAS (NMID: ID1026492784321)"}
                  </p>
                  <a
                    href={qrisUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-10 items-center font-semibold text-forest underline-offset-2 hover:underline"
                  >
                    Buka / Unduh Gambar QRIS Penuh
                  </a>

                  {order.payment_proof_signed_url && (
                    <div className="rounded-lg border border-forest bg-surface p-3 space-y-2">
                      <p className="font-semibold text-forest">
                        Bukti Pembayaran Terunggah
                      </p>
                      <img
                        src={order.payment_proof_signed_url}
                        alt={`Bukti bayar ${order.order_code}`}
                        width="320"
                        height="240"
                        className="max-h-40 w-full rounded bg-canvas object-contain"
                      />
                    </div>
                  )}

                  {proofSuccess && (
                    <p
                      role="status"
                      className="rounded-lg border border-forest bg-surface p-3 font-medium text-forest"
                    >
                      {proofSuccess}
                    </p>
                  )}
                  {proofError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-chili bg-surface p-3 font-medium text-chili-hover"
                    >
                      {proofError}
                    </p>
                  )}

                  <form onSubmit={handleUploadProof} className="space-y-2.5 pt-1">
                    <label
                      htmlFor="checkout-proof-file"
                      className="block text-xs font-semibold text-ink"
                    >
                      {order.payment_proof_signed_url
                        ? "Ganti Foto Bukti Bayar QRIS (JPG/PNG/WebP)"
                        : "Unggah Bukti Bayar QRIS (JPG/PNG/WebP, maks. 2 MB)"}
                    </label>
                    <input
                      ref={proofInputRef}
                      id="checkout-proof-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                      className="block w-full rounded-md border border-control bg-surface p-2 text-xs text-ink"
                    />
                    <motion.button
                      type="submit"
                      disabled={!proofFile || uploadingProof}
                      {...getPressProps(
                        reduceMotion,
                        !proofFile || uploadingProof
                      )}
                      className="min-h-11 rounded-full bg-forest px-5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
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

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap gap-3">
              <Link
                href={trackUrl}
                className="min-h-11 inline-flex items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-canvas hover:opacity-90 transition-opacity"
              >
                Pantau Status di Cek Pesanan
              </Link>
              <Link
                href="/katalog"
                className="min-h-11 inline-flex items-center justify-center rounded-full border border-control bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-sand transition-colors"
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
                      className="min-h-10 rounded-full border border-control bg-canvas px-3.5 text-xs font-semibold text-ink hover:bg-sand"
                    >
                      Tidak
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(true)}
                    className="min-h-11 rounded-full border border-chili/45 bg-canvas px-4 text-xs font-semibold text-chili-hover hover:bg-[var(--tint-chili-soft)]"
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
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-5">
        {latestActive && latestMeta && (
          <div className="rounded-2xl border border-forest bg-surface p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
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
                <h2 className="mt-2.5 font-display text-2xl font-bold text-ink tabular-nums">
                  {latestActive.orderCode}
                </h2>
                <p className="mt-1 text-sm text-muted tabular-nums">
                  {getCourierLabel(latestActive.courier)} ·{" "}
                  {getPaymentMethodLabel(latestActive.paymentMethod)} · Total{" "}
                  <span className="font-semibold text-ink">
                    {formatRupiah(latestActive.totalAmount)}
                  </span>
                </p>
              </div>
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
                className="min-h-11 inline-flex items-center justify-center rounded-full border border-control bg-canvas px-5 text-sm font-semibold text-ink hover:bg-sand transition-colors"
              >
                Belanja Lagi di Katalog
              </Link>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-subtle bg-surface p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-ink">
            Keranjang Belanja Kosong
          </h1>
          <p className="mt-2 text-sm text-muted">
            Pilih varian rasa dan ukuran Cimoring yang masih tersedia di katalog
            dulu untuk memulai pemesanan langsung di website.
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 space-y-8">
      <div className="flex flex-col gap-3 border-b border-subtle pb-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-ink sm:text-4xl">
            Checkout Pesanan
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted sm:text-base">
            Lengkapi alamat pengantaran dan pilih metode pembayaran. Stok
            langsung dikunci saat pesanan dibuat, dengan batas pembayaran QRIS
            24 jam.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid gap-8 lg:grid-cols-12 lg:items-start"
      >
        <div className="lg:col-span-7 space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-chili bg-surface p-4 text-sm font-medium text-chili-hover"
            >
              {error}
            </div>
          )}

          {stockIssues.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-chili bg-[var(--tint-chili-soft)] p-4 space-y-1.5 text-sm text-ink"
            >
              <p className="font-bold text-chili-hover">
                Jumlah di keranjang melebihi sisa stok terbaru:
              </p>
              <ul className="list-disc pl-5 text-xs space-y-1 text-ink">
                {stockIssues.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
              <p className="text-xs text-muted">
                Sesuaikan jumlah item pada daftar produk di bawah sebelum
                melanjutkan.
              </p>
            </div>
          )}

          <section className="rounded-2xl border border-subtle bg-surface p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-3">
              <h2 className="font-display text-xl font-bold text-ink">
                1. Data Penerima &amp; Pengantaran
              </h2>
              {activeUser && (
                <Link
                  href="/akun"
                  className="rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-3 py-1 text-xs font-semibold text-[var(--tint-forest-ink)] hover:opacity-90"
                >
                  Akun: {activeUser.email}
                </Link>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="customer-name"
                  className="block text-sm font-semibold text-ink"
                >
                  Nama Penerima
                </label>
                <input
                  id="customer-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama lengkap kamu"
                  className="mt-1.5 min-h-11 w-full rounded-md border border-control bg-canvas px-3.5 text-sm text-ink placeholder:text-muted"
                />
              </div>

              <div>
                <label
                  htmlFor="customer-wa"
                  className="block text-sm font-semibold text-ink"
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
                  className="mt-1.5 min-h-11 w-full rounded-md border border-control bg-canvas px-3.5 text-sm text-ink placeholder:text-muted"
                />
                <p className="mt-1 text-[11px] text-muted">
                  Digunakan untuk pelacakan di Cek Pesanan dan kontak kurir.
                </p>
              </div>
            </div>

            <fieldset className="space-y-2.5 pt-1">
              <legend className="text-sm font-semibold text-ink">
                Metode Pengantaran
              </legend>
              <div className="space-y-2.5">
                {COURIERS.map((option) => {
                  const selected = courier === option.id;
                  return (
                    <label
                      key={option.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                        selected
                          ? "border-forest bg-sand ring-1 ring-forest"
                          : "border-control bg-canvas hover:border-ink"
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
                        className="mt-1 accent-forest"
                      />
                      <div className="flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-ink">
                            {option.label}
                          </span>
                          <span className="rounded-full border border-subtle bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-forest">
                            {option.badge}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-muted">
                          {option.description}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label
                htmlFor="shipping-address"
                className="block text-sm font-semibold text-ink"
              >
                {isOutOfTown
                  ? "Alamat Lengkap Pengiriman (Luar Kota)"
                  : "Alamat / Titik Temu COD (Purwokerto & Sekitarnya)"}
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
                    ? "Nama jalan, nomor rumah, kecamatan, kota/kabupaten, dan kode pos"
                    : "Contoh: Gerbang utama UMP Dukuhwaluh, Jl. KH. Ahmad Dahlan, Purwokerto"
                }
                className="mt-1.5 w-full rounded-md border border-control bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted"
              />
              {activeUser && (
                <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={saveDefaultAddress}
                    onChange={(e) => setSaveDefaultAddress(e.target.checked)}
                    className="h-4 w-4 accent-forest"
                  />
                  <span>
                    Simpan alamat ini sebagai alamat default di profil akun
                  </span>
                </label>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="order-notes"
                  className="block text-sm font-semibold text-ink"
                >
                  Catatan Singkat (Opsional)
                </label>
                <input
                  id="order-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isOutOfTown
                      ? "Misal: pilihan rasa hampers / jam kirim"
                      : "Misal: antar sore jam 16.00 WIB"
                  }
                  className="mt-1.5 min-h-11 w-full rounded-md border border-control bg-canvas px-3.5 text-sm text-ink placeholder:text-muted"
                />
              </div>

              <div>
                <label
                  htmlFor="referral-code"
                  className="block text-sm font-semibold text-ink"
                >
                  Kode Reseller / Mitra (Opsional)
                </label>
                <input
                  id="referral-code"
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                  placeholder="Kosongkan jika beli langsung"
                  className="mt-1.5 min-h-11 w-full rounded-md border border-control bg-canvas px-3.5 text-sm text-ink placeholder:text-muted"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-subtle bg-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-subtle pb-3">
              <h2 className="font-display text-xl font-bold text-ink">
                2. Metode Pembayaran
              </h2>
              <span className="text-xs font-semibold text-forest">
                {isOutOfTown ? "Wajib QRIS 24 Jam" : "QRIS atau COD Tunai"}
              </span>
            </div>

            <fieldset className="space-y-2.5">
              <legend className="sr-only">Pilih metode pembayaran</legend>
              {PAYMENT_METHODS.map((method) => {
                const disabled = method.id === "cod_tunai" && isOutOfTown;
                const selected = effectivePaymentMethod === method.id;
                return (
                  <label
                    key={method.id}
                    className={`flex items-start gap-3 rounded-xl border p-4 transition-colors ${
                      disabled
                        ? "cursor-not-allowed border-subtle bg-canvas/60 opacity-55"
                        : selected
                        ? "cursor-pointer border-forest bg-sand ring-1 ring-forest"
                        : "cursor-pointer border-control bg-canvas hover:border-ink"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      disabled={disabled}
                      checked={selected}
                      onChange={() => setPaymentMethod(method.id)}
                      className="mt-1 accent-forest"
                    />
                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-ink">
                          {method.label}
                        </span>
                        <span className="rounded-full border border-subtle bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                          {disabled ? "Hanya Purwokerto" : method.badge}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-muted">
                        {method.description}
                      </p>
                    </div>
                  </label>
                );
              })}
            </fieldset>
          </section>

          <section className="rounded-2xl border border-subtle bg-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-subtle pb-3">
              <h2 className="font-display text-xl font-bold text-ink">
                3. Daftar Produk ({totalCount} item)
              </h2>
              <span className="text-xs font-semibold text-muted tabular-nums">
                Total {(totalWeightGrams / 1000).toFixed(2)} kg
              </span>
            </div>

            <ul ref={listRef} className="space-y-3">
              {items.map((item) => {
                const live = liveVariantMap.get(item.variantId);
                const liveStock = live ? live.stockQty : item.stockQty;
                const hasLiveCap = typeof liveStock === "number";
                const exceedsStock = hasLiveCap && item.quantity > liveStock;
                const atMaxStock = hasLiveCap && item.quantity >= liveStock;

                return (
                  <li
                    key={item.variantId}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                      exceedsStock
                        ? "border-chili bg-[var(--tint-chili-soft)]"
                        : "border-subtle bg-canvas"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={
                          item.imageUrl ||
                          "/placeholders/product-placeholder.svg"
                        }
                        alt={item.productName}
                        width="56"
                        height="56"
                        className="h-14 w-14 shrink-0 rounded-lg border border-subtle object-cover bg-sand"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {item.productName}
                        </p>
                        <p className="text-xs text-muted">
                          Kemasan {item.sizeLabel} (
                          {Number(item.weightGrams || 250) * item.quantity} g)
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                          <p className="text-xs font-semibold text-ink tabular-nums">
                            {formatRupiah(item.sellPrice * item.quantity)}
                          </p>
                          {hasLiveCap && (
                            <span
                              className={`text-[11px] font-semibold tabular-nums ${
                                liveStock <= 0 || exceedsStock
                                  ? "text-chili-hover"
                                  : "text-forest"
                              }`}
                            >
                              {liveStock <= 0
                                ? "Stok habis"
                                : `Sisa stok: ${liveStock}`}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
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
                        className="min-h-11 min-w-11 rounded-md border border-control bg-surface text-sm font-semibold text-ink hover:bg-sand transition-colors"
                      >
                        -
                      </motion.button>
                      <span className="min-w-7 text-center text-sm font-semibold text-ink tabular-nums">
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
                        className="min-h-11 min-w-11 rounded-md border border-control bg-surface text-sm font-semibold text-ink hover:bg-sand transition-colors disabled:opacity-40"
                      >
                        +
                      </motion.button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-28 rounded-2xl border border-subtle bg-sand p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              Ringkasan Pesanan
            </h2>
            <p className="mt-1 text-xs text-muted">
              {totalCount} item dengan total berat{" "}
              {(totalWeightGrams / 1000).toFixed(2)} kg
            </p>
          </div>

          <dl className="space-y-2.5 border-t border-subtle pt-4 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Subtotal Produk</dt>
              <dd className="font-semibold text-ink">
                <SlidingRupiah amount={subtotal} />
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Biaya Packing Aman 4 Lapis</dt>
              <dd className="font-semibold text-ink tabular-nums">
                {formatRupiah(packingFee)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Pengantaran</dt>
              <dd className="font-semibold text-ink text-right">
                {isOutOfTown ? "Luar Kota (via Shopee)" : "COD Area Dekat"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Metode Pembayaran</dt>
              <dd className="font-semibold text-forest text-right">
                {getPaymentMethodLabel(effectivePaymentMethod)}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-subtle pt-3 text-base">
              <dt className="font-bold text-ink">
                {isOutOfTown ? "Total Produk + Packing" : "Total Tagihan"}
              </dt>
              <dd className="font-bold text-ink">
                <SlidingRupiah amount={subtotal + packingFee} />
              </dd>
            </div>
          </dl>

          <div
            role="status"
            className="rounded-xl border border-subtle bg-surface p-3.5 text-xs leading-relaxed text-muted"
          >
            <p className="font-semibold text-ink">
              {effectivePaymentMethod === "cod_tunai"
                ? "COD Tunai langsung masuk tahap Sedang Dikemas."
                : "Batas pembayaran QRIS: 24 jam setelah checkout."}
            </p>
            <p className="mt-1">
              {effectivePaymentMethod === "cod_tunai"
                ? "Stok langsung diamankan, lalu tim CimoFood mengemas 4 lapis dan mengunggah foto bukti packing sebelum kurir mengantar."
                : "Scan QRIS TOKO ANDREAS dan unggah bukti bayar di halaman ini. Pesanan yang melewati 24 jam tanpa bukti bayar akan otomatis dibatalkan."}
            </p>
          </div>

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
              : effectivePaymentMethod === "cod_tunai"
              ? "Buat Pesanan COD Sekarang"
              : "Buat Pesanan & Bayar QRIS"}
          </motion.button>
        </aside>
      </form>
    </div>
  );
}
