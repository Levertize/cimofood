"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { toast } from "sonner";
import {
  DEFAULT_QRIS_IMAGE_URL,
  ORDER_STATUS_META,
} from "@/lib/constants";
import {
  formatRupiah,
  getCourierLabel,
  normalizeWhatsapp,
} from "@/lib/pricing";
import {
  TRANSITION,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import {
  removeRecentOrder,
  syncRecentOrderStatuses,
  upsertRecentOrder,
  useRecentOrders,
} from "@/lib/recent-orders";
import { OrderProgressTracker } from "./motion/OrderProgressTracker";
import { SlidingRupiah } from "./motion/MotionPrimitives";

export function TrackOrderView({
  initialCode = "",
  initialWa = "",
  initialResult = null,
  initialError = "",
}) {
  const recentOrders = useRecentOrders();
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);
  const [recentGridRef] = useAutoAnimate({
    duration: 220,
    easing: "ease-out",
  });
  const [code, setCode] = useState(initialCode);
  const [wa, setWa] = useState(initialWa);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [result, setResult] = useState(initialResult);

  const [proofFile, setProofFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [uploadErr, setUploadErr] = useState("");

  const [confirmingReceipt, setConfirmingReceipt] = useState(false);
  const [receiptMsg, setReceiptMsg] = useState("");
  const [receiptErr, setReceiptErr] = useState("");
  const [copiedField, setCopiedField] = useState("");

  const proofInputRef = useRef(null);
  const syncedListRef = useRef(false);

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
      upsertRecentOrder(initialResult.order, "whatsapp_qris");
    }
  }, [initialResult]);

  useEffect(() => {
    if (syncedListRef.current || recentOrders.length === 0) return;
    syncedListRef.current = true;
    syncRecentOrderStatuses(recentOrders);
  }, [recentOrders]);

  async function fetchAndSelectOrder(orderCode, orderWa) {
    setError("");
    setUploadMsg("");
    setUploadErr("");
    setReceiptMsg("");
    setReceiptErr("");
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
      upsertRecentOrder(data.order, "whatsapp_qris");
    } catch (err) {
      setResult(null);
      setError(err.message);
      toast.error(err.message || "Pesanan tidak ditemukan.");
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
      upsertRecentOrder(data.order, "whatsapp_qris");
      setProofFile(null);
      if (proofInputRef.current) proofInputRef.current.value = "";
      setUploadMsg(
        "Bukti pembayaran tersimpan. Admin akan mengecek dan memperbarui status pesanan."
      );
      toast.success("Bukti pembayaran tersimpan", {
        description: "Admin akan mengecek dan memperbarui status pesanan.",
      });
    } catch (err) {
      setUploadErr(err.message);
      toast.error(err.message || "Gagal mengunggah bukti pembayaran.");
    } finally {
      setUploading(false);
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
      upsertRecentOrder(data.order, "whatsapp_qris");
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
      }
    : null;

  const isInProgress =
    order && !["selesai", "dibatalkan"].includes(order.status);
  const canConfirmReceipt =
    order && ["dikirim", "dibayar", "dikemas"].includes(order.status);
  const isOutOfTown = order?.courier === "Luar Kota via Shopee";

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
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-forest">
            Pelacakan &amp; Pembayaran
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-[-0.02em] text-ink sm:text-4xl">
            Cek Pesanan &amp; Pembayaran QRIS
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Pantau status pesanan CimoFood kamu, scan QRIS resmi TOKO ANDREAS
            setelah dikonfirmasi di WhatsApp, atau cek resi kiriman luar kota.
          </p>
        </div>

      {recentOrders.length > 0 && (
        <section className="rounded-2xl border border-subtle bg-surface p-5 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-ink">
              Pesanan Kamu di Perangkat Ini ({recentOrders.length})
            </h2>
            <p className="text-xs text-muted">
              Klik kode pesanan untuk membuka rincian status dan QRIS
              pembayarannya.
            </p>
          </div>

          <div
            ref={recentGridRef}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          >
            {recentOrders.map((item) => {
              const meta = ORDER_STATUS_META[item.status] || {
                shortLabel: item.status,
                tone: "amber",
              };
              const isSelected =
                order &&
                order.order_code.toUpperCase() === item.orderCode.toUpperCase();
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
                    onClick={() =>
                      fetchAndSelectOrder(item.orderCode, item.customerWhatsapp)
                    }
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-ink tabular-nums">
                        {item.orderCode}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          meta.tone === "green"
                            ? "bg-forest text-white"
                            : meta.tone === "red"
                            ? "bg-chili text-white"
                            : "bg-amber-bg text-white"
                        }`}
                      >
                        {meta.shortLabel}
                      </span>
                    </div>
                    <p className="mt-1 break-words text-xs leading-snug text-muted tabular-nums">
                      {getCourierLabel(item.courier)} |{" "}
                      {formatRupiah(item.totalAmount)}
                    </p>
                  </button>

                  <motion.button
                    type="button"
                    onClick={() => {
                      removeRecentOrder(item.orderCode);
                      toast(`Kode ${item.orderCode} dihapus dari perangkat ini`);
                    }}
                    aria-label={`Hapus ${item.orderCode} dari daftar`}
                    {...pressProps}
                    className="min-h-11 shrink-0 rounded-md px-2 text-xs font-medium text-muted hover:text-chili-hover transition-colors"
                  >
                    Hapus
                  </motion.button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <form
        onSubmit={handleSearch}
        className="grid gap-4 rounded-2xl border border-subtle bg-surface p-6 sm:grid-cols-12 sm:items-end"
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
            Nomor WhatsApp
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
              WhatsApp untuk mengecek status. Pembayaran non-tunai menggunakan
              QRIS resmi TOKO ANDREAS berikut setelah stok dikonfirmasi admin
              lewat WhatsApp.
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
                Area dekat Purwokerto &amp; sekitarnya bisa COD (tunai atau
                QRIS saat terima barang). Pesanan luar kota / luar provinsi
                dibayar dulu via QRIS lalu tim kami belikan dan kirimkan lewat
                Shopee.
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

      {order && (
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
                  Penerima: <span className="font-medium text-ink">{order.customer_name}</span> ·{" "}
                  {getCourierLabel(order.courier)}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  statusMeta.tone === "green"
                    ? "bg-forest text-white"
                    : statusMeta.tone === "red"
                    ? "bg-chili text-white"
                    : "bg-amber-bg text-white"
                }`}
              >
                {statusMeta.label}
              </span>
            </div>

            <OrderProgressTracker
              status={order.status}
              isOutOfTown={isOutOfTown}
            />

            {canConfirmReceipt && (
              <div className="rounded-2xl border border-forest bg-sand p-5 space-y-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-ink">
                    Pesanan Sudah Diterima dengan Baik?
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Setelah menerima paket COD atau kiriman Shopee dan mengecek
                    isinya, kamu bisa tekan tombol di bawah untuk menandai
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
                    Nomor Resi / Referensi Pengiriman ({getCourierLabel(order.courier)})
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
              <div className="rounded-xl border border-subtle bg-canvas p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Foto Bukti Packing Aman 4 Lapis
                    </p>
                    <p className="text-xs text-muted">
                      Dokumentasi kemasan sebelum pesanan diantar atau dikirim.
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
                      ? "Info via WA"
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

          {isInProgress && (
            <section className="rounded-2xl border border-subtle bg-surface p-6 space-y-5">
              <div className="space-y-1">
                <h3 className="font-display text-xl font-bold text-ink">
                  Konfirmasi WhatsApp &amp; Pembayaran QRIS
                </h3>
                <p className="text-xs leading-relaxed text-muted">
                  {isOutOfTown
                    ? "Untuk luar kota / luar provinsi, pastikan stok dan ongkir Shopee di WhatsApp dulu, lalu bayar via QRIS TOKO ANDREAS sebelum tim membelikan lewat Shopee."
                    : "Untuk area Purwokerto & sekitarnya, pastikan stok dan titik COD di WhatsApp. Pembayaran bisa tunai saat COD atau scan QRIS TOKO ANDREAS."}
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
                      {paymentInfo?.admin_whatsapp && (
                        <a
                          href={`https://wa.me/${normalizeWhatsapp(
                            paymentInfo.admin_whatsapp
                          )}?text=${encodeURIComponent(
                            `Halo Admin CimoFood, saya mau konfirmasi pesanan ${order.order_code} (${order.customer_name}).`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 items-center rounded-full bg-forest px-5 text-xs font-semibold text-white hover:opacity-95"
                        >
                          Chat Admin via WhatsApp
                        </a>
                      )}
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
                    Unggah Bukti Bayar QRIS (Opsional, bisa juga kirim di WA)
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
        </motion.div>
      )}
      </div>
    </div>
  );
}
