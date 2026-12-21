"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { COURIERS, DEFAULT_QRIS_IMAGE_URL } from "@/lib/constants";
import {
  buildOrderConfirmationText,
  formatRupiah,
  getCourierLabel,
} from "@/lib/pricing";
import {
  EASE,
  SPRING,
  TRANSITION,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import { upsertRecentOrder } from "@/lib/recent-orders";
import { SlidingRupiah } from "./motion/MotionPrimitives";

export function WhatsAppOrderModal({
  open,
  onClose,
  initialItems = [],
  packingFee = 2000,
  onOrderCreated,
}) {
  return (
    <AnimatePresence>
      {open && (
        <WhatsAppOrderModalContent
          key="wa-order-modal"
          onClose={onClose}
          initialItems={initialItems}
          packingFee={packingFee}
          onOrderCreated={onOrderCreated}
        />
      )}
    </AnimatePresence>
  );
}

function WhatsAppOrderModalContent({
  onClose,
  initialItems = [],
  packingFee = 2000,
  onOrderCreated,
}) {
  const [items, setItems] = useState(() =>
    initialItems.map((it) => ({
      ...it,
      quantity: Math.max(1, Number(it.quantity || 1)),
    }))
  );
  const [customerName, setCustomerName] = useState("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState("");
  const [courier, setCourier] = useState(COURIERS[0].id);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdResult, setCreatedResult] = useState(null);
  const [showQris, setShowQris] = useState(false);
  const [copied, setCopied] = useState(false);
  const [popupBlocked, setPopupBlocked] = useState(false);

  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);
  const dialogRef = useRef(null);
  const lastFocusedRef = useRef(null);

  useEffect(() => {
    lastFocusedRef.current = document.activeElement;
    const closeBtn = dialogRef.current?.querySelector("button[data-close-modal]");
    closeBtn?.focus();

    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (lastFocusedRef.current instanceof HTMLElement) {
        lastFocusedRef.current.focus();
      }
    };
  }, [onClose]);

  const subtotal = items.reduce(
    (sum, it) => sum + Number(it.sellPrice || 0) * it.quantity,
    0
  );
  const totalCount = items.reduce((sum, it) => sum + it.quantity, 0);
  const totalEstimate = subtotal + Number(packingFee || 0);
  const isOutOfTown = courier === "Luar Kota via Shopee";

  function updateItemQty(variantId, nextQty) {
    setItems((prev) =>
      prev.map((it) =>
        it.variantId === variantId
          ? { ...it, quantity: Math.max(1, Math.min(99, nextQty)) }
          : it
      )
    );
  }

  async function handleConfirmOrder(e) {
    e.preventDefault();
    if (submitting || items.length === 0) return;

    setError("");
    setPopupBlocked(false);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerWhatsapp,
          courier,
          notes,
          items: items.map((it) => ({
            variantId: it.variantId,
            quantity: it.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mencatat pesanan.");
      }

      upsertRecentOrder(data.order, "whatsapp_qris");
      setCreatedResult(data);
      if (onOrderCreated) onOrderCreated(data);

      toast.success(`Pesanan ${data.order.order_code} tercatat`, {
        description: "Lanjutkan konfirmasi stok lewat WhatsApp admin.",
      });

      if (data.whatsappUrl) {
        const opened = window.open(
          data.whatsappUrl,
          "_blank",
          "noopener,noreferrer"
        );
        if (!opened) {
          setPopupBlocked(true);
        }
      }
    } catch (err) {
      setError(err.message);
      toast.error(err.message || "Gagal mencatat pesanan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Pesan otomatis WhatsApp tersalin");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Gagal menyalin teks. Salin manual dari kotak pratinjau.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <motion.div
        initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.2, ease: EASE.out }}
        className="fixed inset-0 bg-[#121110]/65 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wa-order-modal-title"
        initial={
          reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 14 }
        }
        animate={
          reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }
        }
        exit={
          reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }
        }
        transition={reduceMotion ? { duration: 0 } : TRANSITION.panelIn}
        className="relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-control bg-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-subtle bg-sand px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-amber-ink">
              Konfirmasi Pesanan WhatsApp
            </p>
            <h2
              id="wa-order-modal-title"
              className="mt-0.5 font-display text-xl font-bold text-ink"
            >
              {createdResult?.order
                ? `Pesanan ${createdResult.order.order_code} Tercatat`
                : "Produk akan ditanyakan melalui WhatsApp"}
            </h2>
          </div>

          <motion.button
            type="button"
            data-close-modal
            onClick={onClose}
            aria-label="Tutup jendela konfirmasi"
            {...pressProps}
            className="min-h-11 shrink-0 rounded-md border border-control bg-surface px-3.5 text-sm font-semibold text-ink hover:bg-canvas transition-colors"
          >
            Tutup
          </motion.button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <AnimatePresence mode="wait" initial={false}>
            {createdResult?.order ? (
              <motion.div
                key="wa-modal-success"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={TRANSITION.panelIn}
                className="space-y-4"
              >
                <div
                  role="status"
                  className="rounded-xl border border-forest bg-sand p-4 space-y-1.5 text-sm"
                >
                  <p className="inline-flex items-center gap-2 font-semibold text-forest">
                    <motion.span
                      initial={reduceMotion ? false : { scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={SPRING.pop}
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest text-white"
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 16 16"
                        className="h-3 w-3"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3.5 8.5l3 3 6-7" />
                      </svg>
                    </motion.span>
                    <span>Pesanan masuk ke antrean Pending admin</span>
                  </p>
                <p className="text-xs leading-relaxed text-muted">
                  Kode pesanan{" "}
                  <strong className="text-ink tabular-nums">
                    {createdResult.order.order_code}
                  </strong>{" "}
                  sudah tersimpan di sistem dan perangkat kamu. Lanjutkan chat
                  di WhatsApp untuk cek stok, titik COD, atau konfirmasi ongkir
                  Shopee.
                </p>
              </div>

              {popupBlocked && createdResult.whatsappUrl && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-bg bg-canvas p-3.5 text-xs text-ink"
                >
                  Browser menahan jendela baru WhatsApp. Tekan tombol{" "}
                  <strong>Buka WhatsApp Sekarang</strong> di bawah untuk
                  mengirim pesan otomatisnya.
                </div>
              )}

              <div className="rounded-xl border border-subtle bg-canvas p-4 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Penerima</span>
                  <span className="font-semibold text-ink text-right">
                    {createdResult.order.customer_name} (
                    {createdResult.order.customer_whatsapp})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Pengantaran</span>
                  <span className="font-semibold text-ink text-right">
                    {getCourierLabel(createdResult.order.courier)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-t border-subtle pt-2 text-sm">
                  <span className="font-semibold text-ink">
                    Estimasi Total (+ Packing)
                  </span>
                  <span className="font-bold text-ink tabular-nums">
                    {formatRupiah(createdResult.order.total_amount)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                {createdResult.whatsappUrl ? (
                  <a
                    href={createdResult.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-11 flex-1 inline-flex items-center justify-center rounded-full bg-forest px-5 text-sm font-semibold text-white hover:opacity-95"
                  >
                    Buka WhatsApp Sekarang
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        buildOrderConfirmationText(createdResult.order)
                      )
                    }
                    className="min-h-11 flex-1 rounded-full bg-forest px-5 text-sm font-semibold text-white hover:opacity-95"
                  >
                    {copied
                      ? "Pesan WA Tersalin"
                      : "Salin Pesan Otomatis WA (No. Admin Belum Diisi)"}
                  </button>
                )}

                <Link
                  href={`/cek-pesanan?code=${encodeURIComponent(
                    createdResult.order.order_code
                  )}&wa=${encodeURIComponent(
                    createdResult.order.customer_whatsapp
                  )}`}
                  onClick={onClose}
                  className="min-h-11 inline-flex items-center justify-center rounded-full border border-control bg-surface px-4 text-sm font-semibold text-ink hover:bg-sand"
                >
                  Cek Status
                </Link>
              </div>

              <div className="rounded-xl border border-subtle bg-canvas p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink">
                    Pratinjau Pesan Otomatis WhatsApp
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        buildOrderConfirmationText(createdResult.order)
                      )
                    }
                    className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
                  >
                    {copied ? "Tersalin" : "Salin Teks"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-lg border border-subtle bg-surface p-3 text-xs leading-relaxed text-muted">
                  {buildOrderConfirmationText(createdResult.order)}
                </pre>
              </div>

              <div className="rounded-xl border border-subtle bg-sand p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Pembayaran via QRIS TOKO ANDREAS
                    </p>
                    <p className="text-xs text-muted">
                      Tunggu konfirmasi stok &amp; total dari admin di WA
                      sebelum melakukan pembayaran.
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    onClick={() => setShowQris((prev) => !prev)}
                    aria-expanded={showQris}
                    {...pressProps}
                    className="min-h-10 rounded-md border border-control bg-surface px-3 text-xs font-semibold text-ink hover:bg-canvas transition-colors"
                  >
                    {showQris ? "Sembunyikan QRIS" : "Lihat QRIS"}
                  </motion.button>
                </div>

                <AnimatePresence initial={false}>
                  {showQris && (
                    <motion.div
                      key="qris-collapse"
                      initial={
                        reduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, height: 0 }
                      }
                      animate={
                        reduceMotion
                          ? { opacity: 1 }
                          : { opacity: 1, height: "auto" }
                      }
                      exit={
                        reduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, height: 0 }
                      }
                      transition={{
                        duration: reduceMotion ? 0 : 0.24,
                        ease: EASE.out,
                      }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-2 border-t border-subtle pt-3">
                        <div className="inline-block rounded-xl border border-subtle bg-white p-2.5">
                          <img
                            src={
                              createdResult.paymentInfo?.qris_image_url ||
                              DEFAULT_QRIS_IMAGE_URL
                            }
                            alt="QRIS Resmi TOKO ANDREAS CimoFood"
                            width="220"
                            height="295"
                            className="h-auto w-56 max-w-full rounded object-contain"
                          />
                        </div>
                        <div>
                          <a
                            href={
                              createdResult.paymentInfo?.qris_image_url ||
                              DEFAULT_QRIS_IMAGE_URL
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
                          >
                            Buka / Unduh Gambar QRIS Penuh
                          </a>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              </motion.div>
            ) : (
              <motion.form
                key="wa-modal-form"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.16 }}
                onSubmit={handleConfirmOrder}
                className="space-y-4"
              >
              <div
                role="status"
                className="rounded-xl border border-amber-bg bg-sand p-3.5 text-xs leading-relaxed text-ink"
              >
                <p className="font-semibold">
                  Produk akan ditanyakan melalui WhatsApp.
                </p>
                <p className="mt-1 text-muted">
                  Saat kamu klik konfirmasi, pesanan langsung tercatat sebagai{" "}
                  <strong className="text-ink">Pending</strong> di admin dan
                  chat WhatsApp otomatis menanyakan{" "}
                  <em>&ldquo;Apakah produk ini masih ada?&rdquo;</em>.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-chili bg-canvas p-3.5 text-xs font-semibold text-chili-hover"
                >
                  {error}
                </div>
              )}

              <ul className="space-y-2">
                {items.map((item) => (
                  <li
                    key={item.variantId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-subtle bg-canvas p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">
                        {item.productName}
                      </p>
                      <p className="text-xs text-muted tabular-nums">
                        {item.sizeLabel} ({formatRupiah(item.sellPrice)})
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <motion.button
                        type="button"
                        onClick={() =>
                          updateItemQty(item.variantId, item.quantity - 1)
                        }
                        disabled={item.quantity <= 1}
                        aria-label={`Kurangi jumlah ${item.productName}`}
                        {...getPressProps(reduceMotion, item.quantity <= 1)}
                        className="min-h-11 min-w-11 rounded-md border border-control bg-surface text-sm font-semibold text-ink hover:bg-sand transition-colors disabled:opacity-40"
                      >
                        -
                      </motion.button>
                      <span className="min-w-7 text-center text-sm font-semibold text-ink tabular-nums">
                        {item.quantity}
                      </span>
                      <motion.button
                        type="button"
                        onClick={() =>
                          updateItemQty(item.variantId, item.quantity + 1)
                        }
                        aria-label={`Tambah jumlah ${item.productName}`}
                        {...pressProps}
                        className="min-h-11 min-w-11 rounded-md border border-control bg-surface text-sm font-semibold text-ink hover:bg-sand transition-colors"
                      >
                        +
                      </motion.button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="wa-modal-name"
                    className="block text-xs font-semibold text-ink"
                  >
                    Nama Pembeli
                  </label>
                  <input
                    id="wa-modal-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nama lengkap kamu"
                    className="mt-1 min-h-11 w-full rounded-md border border-control bg-canvas px-3 text-sm text-ink placeholder:text-muted"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wa-modal-phone"
                    className="block text-xs font-semibold text-ink"
                  >
                    Nomor WhatsApp Aktif
                  </label>
                  <input
                    id="wa-modal-phone"
                    type="tel"
                    required
                    value={customerWhatsapp}
                    onChange={(e) => setCustomerWhatsapp(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="mt-1 min-h-11 w-full rounded-md border border-control bg-canvas px-3 text-sm text-ink placeholder:text-muted"
                  />
                </div>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold text-ink">
                  Pilih Metode Pengantaran
                </legend>
                <div className="space-y-2">
                  {COURIERS.map((option) => {
                    const selected = courier === option.id;
                    return (
                      <label
                        key={option.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors ${
                          selected
                            ? "border-forest bg-sand ring-1 ring-forest"
                            : "border-control bg-canvas hover:border-ink"
                        }`}
                      >
                        <input
                          type="radio"
                          name="wa-modal-courier"
                          value={option.id}
                          checked={selected}
                          onChange={() => setCourier(option.id)}
                          className="mt-1 accent-forest"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="text-sm font-bold text-ink">
                              {option.label}
                            </span>
                            <span className="rounded-full border border-subtle bg-surface px-2 py-0.5 text-[11px] font-semibold text-forest">
                              {option.badge}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-muted">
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
                  htmlFor="wa-modal-notes"
                  className="block text-xs font-semibold text-ink"
                >
                  Catatan Singkat (Opsional)
                </label>
                <input
                  id="wa-modal-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isOutOfTown
                      ? "Misal: kirim ke Bandung / tanya estimasi ongkir Shopee"
                      : "Misal: COD dekat kampus UMP sore hari"
                  }
                  className="mt-1 min-h-11 w-full rounded-md border border-control bg-canvas px-3 text-sm text-ink placeholder:text-muted"
                />
              </div>

              <dl className="space-y-1.5 rounded-xl border border-subtle bg-canvas p-3.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">
                    Subtotal Produk ({totalCount} item)
                  </dt>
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
                <div className="flex justify-between gap-2 border-t border-subtle pt-2 text-sm">
                  <dt className="font-bold text-ink">
                    {isOutOfTown
                      ? "Estimasi (Belum Ongkir Shopee)"
                      : "Total Estimasi"}
                  </dt>
                  <dd className="font-bold text-ink">
                    <SlidingRupiah amount={totalEstimate} />
                  </dd>
                </div>
              </dl>

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row">
                <motion.button
                  type="button"
                  onClick={onClose}
                  {...pressProps}
                  className="min-h-11 rounded-full border border-control bg-surface px-5 text-sm font-semibold text-ink hover:bg-sand transition-colors"
                >
                  Batal
                </motion.button>
                <motion.button
                  type="submit"
                  disabled={submitting || items.length === 0}
                  {...getPressProps(
                    reduceMotion,
                    submitting || items.length === 0
                  )}
                  className="min-h-11 flex-1 rounded-full bg-chili px-5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors disabled:opacity-60"
                >
                  {submitting
                    ? "Mencatat & Membuka WhatsApp..."
                    : "Konfirmasi & Lanjut ke WhatsApp"}
                </motion.button>
              </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
