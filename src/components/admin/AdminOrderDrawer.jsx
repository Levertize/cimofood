"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ADMIN_ORDER_STATUS_OPTIONS,
  ORDER_STATUS_META,
  getOrderFlowStepIndex,
  isUnpaidOrderStatus,
} from "@/lib/constants";
import {
  formatRupiah,
  getCourierLabel,
  getPaymentMethodLabel,
  normalizeWhatsapp,
} from "@/lib/pricing";
import {
  EASE,
  TRANSITION,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import { OrderCountdown } from "../OrderCountdown";

function getOrderToneBadgeClass(tone) {
  if (tone === "green") return "bg-forest text-white";
  if (tone === "forest-soft") {
    return "border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] text-[var(--tint-forest-ink)]";
  }
  if (tone === "ink") return "bg-ink text-canvas";
  if (tone === "red") return "bg-chili text-white";
  return "bg-amber-bg text-white";
}

function formatFileSizeKb(bytes) {
  if (!bytes) return "";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function CompactOrderStageIndicator({ status, isOutOfTown, isCodCash }) {
  if (status === "dibatalkan") {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-chili/35 bg-[var(--tint-chili-soft)] px-3.5 py-2.5 text-xs">
        <span className="font-semibold text-chili-hover">
          Alur Terhenti: Pesanan Dibatalkan
        </span>
        <span className="text-[11px] text-muted">Stok dikembalikan</span>
      </div>
    );
  }

  const currentIdx = Math.max(0, getOrderFlowStepIndex(status));
  const steps = [
    { id: "unpaid", label: isCodCash ? "Masuk" : "Bayar" },
    { id: "verify", label: isCodCash ? "COD" : "Cek" },
    { id: "packing", label: "Kemas" },
    { id: "shipping", label: "Kirim" },
    { id: "done", label: "Selesai" },
  ];

  return (
    <div className="rounded-xl border border-subtle bg-canvas px-4 py-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold uppercase tracking-[0.06em] text-muted">
          Progres Tahap
        </span>
        <span className="font-semibold text-forest tabular-nums">
          {currentIdx === 4
            ? "Tuntas · 5 dari 5"
            : `Tahap ${currentIdx + 1} dari 5 · ${
                isOutOfTown ? "Shopee" : "COD"
              }`}
        </span>
      </div>

      <ol className="relative grid grid-cols-5 gap-1">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[10%] right-[10%] top-[11px] h-[2px] bg-subtle"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[10%] top-[11px] h-[2px] bg-forest transition-[width] duration-200"
          style={{ width: `${(currentIdx / 4) * 80}%` }}
        />

        {steps.map((step, idx) => {
          const reached = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          const isPassed = idx < currentIdx || (idx === 4 && currentIdx === 4);

          return (
            <li
              key={step.id}
              aria-current={isCurrent ? "step" : undefined}
              className="relative z-10 flex flex-col items-center text-center"
            >
              <span
                className={`grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold tabular-nums transition-colors duration-150 ${
                  isCurrent
                    ? "bg-forest text-white ring-4 ring-[var(--tint-forest-soft)]"
                    : reached
                    ? "bg-forest text-white"
                    : "border border-subtle bg-surface text-muted"
                }`}
              >
                {isPassed ? (
                  <svg
                    viewBox="0 0 12 12"
                    className="h-3 w-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M2.5 6.3 5 8.8 9.5 3.5" />
                  </svg>
                ) : (
                  idx + 1
                )}
              </span>
              <span
                className={`mt-1.5 text-[11px] leading-tight ${
                  reached ? "font-semibold text-ink" : "font-medium text-muted"
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function AdminOrderDrawerContent({
  selectedOrder,
  onClose,
  drawerFeedback,
  drawerError,
  savingOrder,
  editShipping,
  setEditShipping,
  editStatus,
  setEditStatus,
  editTracking,
  setEditTracking,
  editAddress,
  setEditAddress,
  editNotes,
  setEditNotes,
  onPersistOrderUpdate,
  onSaveOrder,
  packingFile,
  setPackingFile,
  packingInputRef,
  uploadingPacking,
  onUploadPackingProof,
  onRemovePackingProof,
}) {
  const reduceMotion = useSafeReducedMotion();
  const drawerRef = useRef(null);

  useEffect(() => {
    drawerRef.current?.focus();
  }, [selectedOrder?.id]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape" && !savingOrder && !uploadingPacking) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, savingOrder, uploadingPacking]);

  const isUnpaid = isUnpaidOrderStatus(selectedOrder.status);
  const isVerifying = selectedOrder.status === "verifikasi_bayar";
  const isPacking =
    selectedOrder.status === "dikemas" || selectedOrder.status === "dibayar";
  const isShipped = selectedOrder.status === "dikirim";
  const isHistory =
    selectedOrder.status === "selesai" ||
    selectedOrder.status === "dibatalkan";
  const isOutOfTown = selectedOrder.courier === "Luar Kota via Shopee";
  const isCodCash = selectedOrder.payment_method === "cod_tunai";
  const hasPackingPhoto = Boolean(selectedOrder.packing_proof_signed_url);
  const hasPaymentPhoto = Boolean(selectedOrder.payment_proof_signed_url);

  const waShareUrl = `https://wa.me/${normalizeWhatsapp(
    selectedOrder.customer_whatsapp
  )}?text=${encodeURIComponent(
    `Halo ${selectedOrder.customer_name}, update pesanan CimoFood ${
      selectedOrder.order_code
    } (${getCourierLabel(selectedOrder.courier)}): total ${formatRupiah(
      Number(selectedOrder.subtotal_sell || 0) +
        Number(selectedOrder.packing_fee || 0) +
        Number(editShipping || 0)
    )}.${editTracking ? ` Nomor resi: ${editTracking}.` : ""}`
  )}`;

  const stageSubtitle = isUnpaid
    ? "Tahap 1: Menunggu Pembayaran QRIS (24 Jam)"
    : isVerifying
    ? "Tahap 2: Verifikasi Bukti Pembayaran QRIS"
    : isPacking
    ? "Tahap 3: Pengemasan 4 Lapis & Foto Bukti Packing"
    : isShipped
    ? "Tahap 4: Pengiriman & Penyelesaian Pesanan"
    : selectedOrder.status === "selesai"
    ? "Arsip Riwayat: Pesanan Selesai"
    : "Arsip Riwayat: Pesanan Dibatalkan";

  const statusMeta = ORDER_STATUS_META[selectedOrder.status];
  const packingFeeNum = Number(selectedOrder.packing_fee || 0);
  const shippingCostNum = Number(selectedOrder.shipping_cost || 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={
          reduceMotion ? TRANSITION.instant : { duration: 0.2, ease: EASE.out }
        }
        className="fixed inset-0 bg-[#121110]/55 backdrop-blur-[2px]"
        onClick={() => {
          if (!savingOrder && !uploadingPacking) onClose();
        }}
        aria-hidden="true"
      />

      <motion.aside
        ref={drawerRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Detail pesanan ${selectedOrder.order_code}`}
        initial={reduceMotion ? { opacity: 0 } : { x: "100%" }}
        animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
        exit={reduceMotion ? { opacity: 0 } : { x: "100%" }}
        transition={
          reduceMotion ? TRANSITION.instant : { duration: 0.22, ease: EASE.out }
        }
        className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-subtle bg-surface shadow-2xl outline-none"
      >
        {/* Sticky Top Header */}
        <div className="shrink-0 flex items-start justify-between gap-3 border-b border-subtle bg-surface px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-forest">
              {stageSubtitle}
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-semibold text-ink tabular-nums">
              {selectedOrder.order_code}
            </h2>
            <p className="mt-0.5 text-xs text-muted tabular-nums sm:text-sm">
              {selectedOrder.customer_name} ({selectedOrder.customer_whatsapp})
            </p>
            {(selectedOrder.customer_account_email || selectedOrder.user_id) && (
              <p className="mt-1.5 inline-flex items-center rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--tint-forest-ink)]">
                Akun terdaftar:{" "}
                {selectedOrder.customer_account_email || "Terhubung"}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={savingOrder || uploadingPacking}
            onClick={onClose}
            className="min-h-10 shrink-0 rounded-full border border-subtle bg-canvas px-3.5 text-xs font-semibold text-ink transition-colors duration-150 hover:border-ink/40 hover:bg-sand disabled:opacity-50"
          >
            Tutup
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 sm:px-6">
          {drawerFeedback && (
            <div
              role="status"
              className="rounded-xl border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--tint-forest-ink)]"
            >
              {drawerFeedback}
            </div>
          )}

          {drawerError && (
            <div
              role="alert"
              className="rounded-xl border border-chili/45 bg-[var(--tint-chili-soft)] px-3.5 py-2.5 text-xs font-medium text-chili-hover"
            >
              {drawerError}
            </div>
          )}

          <CompactOrderStageIndicator
            status={selectedOrder.status}
            isOutOfTown={isOutOfTown}
            isCodCash={isCodCash}
          />

          {/* Compact Order Summary Card */}
          <div className="rounded-xl border border-subtle bg-canvas p-4 space-y-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getOrderToneBadgeClass(
                  statusMeta?.tone
                )}`}
              >
                {statusMeta?.label || selectedOrder.status}
              </span>
              <span className="rounded-md border border-subtle bg-surface px-2.5 py-0.5 text-xs font-semibold text-forest">
                {getPaymentMethodLabel(selectedOrder.payment_method)}
              </span>
            </div>

            <dl className="space-y-1.5 text-xs text-muted">
              <div>
                <dt className="inline font-semibold text-ink">Pengantaran: </dt>
                <dd className="inline">{getCourierLabel(selectedOrder.courier)}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-ink">
                  Alamat / Titik COD:{" "}
                </dt>
                <dd className="inline">{selectedOrder.shipping_address}</dd>
              </div>
              {selectedOrder.notes && (
                <div>
                  <dt className="inline font-semibold text-ink">Catatan: </dt>
                  <dd className="inline">{selectedOrder.notes}</dd>
                </div>
              )}
              {selectedOrder.referral_code && (
                <div>
                  <dt className="inline font-semibold text-ink">
                    Kode Reseller:{" "}
                  </dt>
                  <dd className="inline tabular-nums">
                    {selectedOrder.referral_code}
                  </dd>
                </div>
              )}
            </dl>

            <div className="border-t border-subtle pt-3 space-y-1.5 text-xs">
              {(selectedOrder.items || []).map((it, idx) => (
                <div
                  key={it.id || idx}
                  className="flex items-baseline justify-between gap-3 text-ink"
                >
                  <span className="min-w-0">
                    {it.product_name}{" "}
                    <span className="text-muted">({it.size_label})</span> x
                    <span className="tabular-nums">{it.quantity}</span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {formatRupiah(it.unit_sell_price * it.quantity)}
                  </span>
                </div>
              ))}

              {(packingFeeNum > 0 || shippingCostNum > 0) && (
                <div className="border-t border-subtle/70 pt-1.5 space-y-1 text-[11px] text-muted tabular-nums">
                  {packingFeeNum > 0 && (
                    <div className="flex justify-between gap-2">
                      <span>Biaya Packing 4 Lapis</span>
                      <span>{formatRupiah(packingFeeNum)}</span>
                    </div>
                  )}
                  {shippingCostNum > 0 && (
                    <div className="flex justify-between gap-2">
                      <span>Ongkos Kirim</span>
                      <span>{formatRupiah(shippingCostNum)}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-baseline justify-between gap-2 border-t border-subtle pt-2 text-sm font-bold text-ink tabular-nums">
                <span>Total Tagihan</span>
                <span>{formatRupiah(selectedOrder.total_amount)}</span>
              </div>
            </div>
          </div>

          {/* Stage 1: Unpaid */}
          {isUnpaid && (
            <div className="space-y-4">
              {!isCodCash && (
                <OrderCountdown
                  expiresAt={selectedOrder.payment_expires_at}
                  createdAt={selectedOrder.created_at}
                />
              )}

              <div className="rounded-xl border border-amber-bg/35 bg-sand p-4 space-y-3">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Pembeli Belum Mengunggah Bukti Bayar QRIS
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Pesanan akan otomatis pindah ke tab{" "}
                    <strong className="text-ink">Cek Bukti Bayar</strong> begitu
                    pembeli mengunggah foto QRIS, atau otomatis batal jika
                    melewati 24 jam.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <motion.button
                    type="button"
                    disabled={savingOrder}
                    onClick={() => onPersistOrderUpdate("dikemas")}
                    {...getPressProps(reduceMotion, savingOrder)}
                    className="min-h-11 flex-1 rounded-full bg-forest px-4 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95 disabled:opacity-60"
                  >
                    Konfirmasi Lunas &amp; Kemas
                  </motion.button>
                  <button
                    type="button"
                    disabled={savingOrder}
                    onClick={() => onPersistOrderUpdate("dibatalkan")}
                    className="min-h-11 rounded-full border border-chili/45 bg-canvas px-4 text-xs font-semibold text-chili-hover transition-colors duration-150 hover:bg-[var(--tint-chili-soft)] disabled:opacity-60"
                  >
                    Batalkan
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Stage 2: Verifying Payment */}
          {isVerifying && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">
                    Bukti Pembayaran QRIS Pembeli
                  </h3>
                  <span className="rounded-full border border-subtle bg-sand px-2.5 py-0.5 text-xs font-semibold text-ink tabular-nums">
                    Cocokkan: {formatRupiah(selectedOrder.total_amount)}
                  </span>
                </div>

                {hasPaymentPhoto ? (
                  <div className="product-photo-frame overflow-hidden rounded-xl border border-subtle bg-canvas p-2.5 space-y-2">
                    <img
                      src={selectedOrder.payment_proof_signed_url}
                      alt={`Bukti pembayaran ${selectedOrder.order_code}`}
                      width="480"
                      height="360"
                      className="max-h-72 w-full rounded-lg object-contain"
                    />
                    <div className="flex justify-end px-1">
                      <a
                        href={selectedOrder.payment_proof_signed_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
                      >
                        Buka Foto Penuh
                      </a>
                    </div>
                  </div>
                ) : (
                  <p className="rounded-xl border border-amber-bg/35 bg-sand p-3.5 text-xs text-amber-ink">
                    File bukti pembayaran belum terbaca. Minta pembeli mengunggah
                    ulang bukti QRIS.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-subtle bg-sand p-4 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-ink">
                    Keputusan Verifikasi Pembayaran
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Jika nominal QRIS sudah masuk sesuai tagihan, setujui agar
                    pesanan berpindah ke tab{" "}
                    <strong className="text-ink">Perlu Dikemas</strong> untuk
                    proses packing 4 lapis.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <motion.button
                    type="button"
                    disabled={savingOrder}
                    onClick={() => onPersistOrderUpdate("dikemas")}
                    {...getPressProps(reduceMotion, savingOrder)}
                    className="min-h-11 flex-1 rounded-full bg-forest px-4 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95 disabled:opacity-60"
                  >
                    Setujui Bukti &amp; Mulai Kemas
                  </motion.button>
                  <button
                    type="button"
                    disabled={savingOrder}
                    onClick={() => onPersistOrderUpdate("menunggu_pembayaran")}
                    className="min-h-11 rounded-full border border-subtle bg-surface px-3.5 text-xs font-semibold text-ink transition-colors duration-150 hover:border-ink/40 hover:bg-canvas disabled:opacity-60"
                  >
                    Minta Upload Ulang
                  </button>
                </div>

                <button
                  type="button"
                  disabled={savingOrder}
                  onClick={() => onPersistOrderUpdate("dibatalkan")}
                  className="min-h-10 w-full rounded-full border border-chili/45 bg-canvas px-4 text-xs font-semibold text-chili-hover transition-colors duration-150 hover:bg-[var(--tint-chili-soft)] disabled:opacity-60"
                >
                  Tolak &amp; Batalkan Pesanan
                </button>
              </div>
            </div>
          )}

          {/* Stage 3: Packing */}
          {isPacking && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">
                      Foto Bukti Packing Aman 4 Lapis
                    </h3>
                    <p className="text-[11px] text-muted">
                      Wajib diunggah sebelum pesanan ditandai dikirim.
                    </p>
                  </div>
                  {hasPackingPhoto && (
                    <button
                      type="button"
                      onClick={onRemovePackingProof}
                      disabled={uploadingPacking}
                      className="text-xs font-semibold text-chili-hover underline-offset-2 hover:underline disabled:opacity-60"
                    >
                      Hapus Foto
                    </button>
                  )}
                </div>

                {hasPackingPhoto ? (
                  <div className="product-photo-frame overflow-hidden rounded-xl border border-[var(--tint-forest-border)] bg-canvas p-2.5 space-y-2">
                    <img
                      src={selectedOrder.packing_proof_signed_url}
                      alt={`Foto packing ${selectedOrder.order_code}`}
                      width="480"
                      height="360"
                      className="max-h-60 w-full rounded-lg object-contain"
                    />
                    <div className="flex justify-end px-1">
                      <a
                        href={selectedOrder.packing_proof_signed_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
                      >
                        Buka Foto Penuh
                      </a>
                    </div>
                  </div>
                ) : (
                  <div
                    role="alert"
                    className="rounded-xl border border-amber-bg/35 bg-sand p-3.5 text-xs leading-relaxed text-ink"
                  >
                    <strong>Belum ada foto bukti packing.</strong> Unggah foto
                    paket 4 lapis (JPG, PNG, WebP, maks. 2 MB) agar tombol{" "}
                    <strong>Tandai Pesanan Dikirim</strong> aktif dan pembeli
                    bisa melihat foto paketnya.
                  </div>
                )}

                <div className="space-y-2.5">
                  <label
                    htmlFor="upload-packing-input"
                    className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-control/60 bg-canvas px-4 py-4 text-center transition-colors duration-150 hover:border-ink hover:bg-sand/60 focus-within:border-ink focus-within:ring-2 focus-within:ring-forest/30"
                  >
                    <input
                      ref={packingInputRef}
                      id="upload-packing-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        setPackingFile(e.target.files?.[0] || null)
                      }
                      className="sr-only"
                    />
                    <span className="grid h-9 w-9 place-items-center rounded-full border border-subtle bg-surface text-muted">
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        className="h-4 w-4"
                        aria-hidden="true"
                      >
                        <path
                          d="M10 13.5V4.5m0 0L6.75 7.75M10 4.5l3.25 3.25M4 13.5v1.25A1.25 1.25 0 0 0 5.25 16h9.5A1.25 1.25 0 0 0 16 14.75V13.5"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    {packingFile ? (
                      <div className="min-w-0 max-w-full space-y-0.5">
                        <p className="truncate text-xs font-semibold text-ink">
                          {packingFile.name}
                        </p>
                        <p className="text-[11px] text-forest tabular-nums">
                          Siap diunggah ({formatFileSizeKb(packingFile.size)}) ·
                          Klik untuk ganti file
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-ink">
                          {hasPackingPhoto
                            ? "Pilih foto baru untuk mengganti bukti packing"
                            : "Pilih foto bukti packing 4 lapis"}
                        </p>
                        <p className="text-[11px] text-muted">
                          Format JPG, PNG, atau WebP (maks. 2 MB)
                        </p>
                      </div>
                    )}
                  </label>

                  <motion.button
                    type="button"
                    onClick={onUploadPackingProof}
                    disabled={uploadingPacking || !packingFile}
                    {...getPressProps(
                      reduceMotion,
                      uploadingPacking || !packingFile
                    )}
                    className={`min-h-10 w-full rounded-full px-4 text-xs font-semibold transition-colors duration-150 disabled:opacity-55 ${
                      packingFile
                        ? "bg-ink text-canvas hover:opacity-90"
                        : "border border-subtle bg-sand text-muted"
                    }`}
                  >
                    {uploadingPacking
                      ? "Mengunggah Foto Packing..."
                      : hasPackingPhoto
                      ? "Ganti Foto Bukti Packing"
                      : "Unggah Foto Bukti Packing 4 Lapis"}
                  </motion.button>
                </div>
              </div>

              {isOutOfTown && (
                <div className="grid gap-3 rounded-xl border border-subtle bg-canvas p-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="packing-tracking"
                      className="block text-xs font-semibold text-ink"
                    >
                      Nomor Resi Shopee
                    </label>
                    <input
                      id="packing-tracking"
                      type="text"
                      value={editTracking}
                      onChange={(e) => setEditTracking(e.target.value)}
                      placeholder="Isi resi pengiriman Shopee"
                      className="mt-1 min-h-10 w-full rounded-md border border-subtle bg-surface px-3 text-sm text-ink transition-colors duration-150 focus:border-ink focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="packing-shipping"
                      className="block text-xs font-semibold text-ink"
                    >
                      Ongkir Shopee (Rp)
                    </label>
                    <input
                      id="packing-shipping"
                      type="number"
                      min="0"
                      value={editShipping}
                      onChange={(e) => setEditShipping(e.target.value)}
                      className="mt-1 min-h-10 w-full rounded-md border border-subtle bg-surface px-3 text-sm text-ink tabular-nums transition-colors duration-150 focus:border-ink focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-[var(--tint-forest-border)] bg-sand p-4 space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-ink">
                    {hasPackingPhoto
                      ? "Foto bukti packing 4 lapis siap. Pesanan boleh dikirim."
                      : "Unggah foto bukti packing di atas dulu sebelum mengirim."}
                  </p>
                  {isCodCash && (
                    <p className="text-xs text-muted tabular-nums">
                      Pengingat COD Tunai: tagih{" "}
                      <strong className="text-ink">
                        {formatRupiah(selectedOrder.total_amount)}
                      </strong>{" "}
                      saat paket diterima pembeli.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <motion.button
                    type="button"
                    disabled={savingOrder || !hasPackingPhoto}
                    onClick={() => onPersistOrderUpdate("dikirim")}
                    {...getPressProps(
                      reduceMotion,
                      savingOrder || !hasPackingPhoto
                    )}
                    className="min-h-11 flex-1 rounded-full bg-forest px-4 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95 disabled:opacity-45"
                  >
                    {hasPackingPhoto
                      ? "Tandai Pesanan Dikirim"
                      : "Terkunci: Upload Foto Packing Dulu"}
                  </motion.button>
                  <button
                    type="button"
                    disabled={savingOrder}
                    onClick={() => onPersistOrderUpdate("dibatalkan")}
                    className="min-h-11 rounded-full border border-chili/45 bg-canvas px-4 text-xs font-semibold text-chili-hover transition-colors duration-150 hover:bg-[var(--tint-chili-soft)] disabled:opacity-60"
                  >
                    Batalkan
                  </button>
                </div>
              </div>

              {hasPaymentPhoto && (
                <details className="rounded-xl border border-subtle bg-canvas p-3.5">
                  <summary className="text-xs font-semibold text-forest">
                    Lihat Arsip Bukti Bayar QRIS (Sudah Diverifikasi)
                  </summary>
                  <div className="product-photo-frame mt-3 overflow-hidden rounded-lg bg-surface p-1.5">
                    <img
                      src={selectedOrder.payment_proof_signed_url}
                      alt={`Arsip bukti bayar ${selectedOrder.order_code}`}
                      width="480"
                      height="360"
                      className="max-h-52 w-full rounded-md object-contain"
                    />
                  </div>
                </details>
              )}
            </div>
          )}

          {/* Stage 4: Shipped */}
          {isShipped && (
            <div className="space-y-4">
              {hasPackingPhoto && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-ink">
                      Foto Bukti Packing 4 Lapis (Terkirim)
                    </h3>
                    <a
                      href={selectedOrder.packing_proof_signed_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
                    >
                      Lihat Penuh
                    </a>
                  </div>
                  <div className="product-photo-frame overflow-hidden rounded-xl border border-[var(--tint-forest-border)] bg-canvas p-2.5">
                    <img
                      src={selectedOrder.packing_proof_signed_url}
                      alt={`Foto packing ${selectedOrder.order_code}`}
                      width="480"
                      height="360"
                      className="max-h-56 w-full rounded-lg object-contain"
                    />
                  </div>
                </div>
              )}

              {isOutOfTown && (
                <div className="rounded-xl border border-subtle bg-canvas p-3.5 space-y-2">
                  <label
                    htmlFor="shipped-tracking"
                    className="block text-xs font-semibold text-ink"
                  >
                    Nomor Resi Pengiriman Shopee
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="shipped-tracking"
                      type="text"
                      value={editTracking}
                      onChange={(e) => setEditTracking(e.target.value)}
                      placeholder="Masukkan atau perbarui nomor resi"
                      className="min-h-10 flex-1 rounded-md border border-subtle bg-surface px-3 text-sm text-ink transition-colors duration-150 focus:border-ink focus:outline-none"
                    />
                    <motion.button
                      type="button"
                      disabled={savingOrder}
                      onClick={() => onPersistOrderUpdate("dikirim")}
                      {...getPressProps(reduceMotion, savingOrder)}
                      className="min-h-10 shrink-0 rounded-md bg-ink px-3.5 text-xs font-semibold text-canvas transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
                    >
                      Simpan Resi
                    </motion.button>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-[var(--tint-forest-border)] bg-sand p-4 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-ink">
                    Paket Sudah Diterima Pembeli?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Pembeli juga bisa menekan tombol Pesanan Diterima di Cek
                    Pesanan. Admin dapat menandai selesai di sini jika paket
                    COD atau Shopee sudah tuntas.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <motion.button
                    type="button"
                    disabled={savingOrder}
                    onClick={() => onPersistOrderUpdate("selesai")}
                    {...getPressProps(reduceMotion, savingOrder)}
                    className="min-h-11 flex-1 rounded-full bg-forest px-4 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95 disabled:opacity-60"
                  >
                    Tandai Selesai (Masuk Omzet)
                  </motion.button>
                  <button
                    type="button"
                    disabled={savingOrder}
                    onClick={() => onPersistOrderUpdate("dibatalkan")}
                    className="min-h-11 rounded-full border border-chili/45 bg-canvas px-4 text-xs font-semibold text-chili-hover transition-colors duration-150 hover:bg-[var(--tint-chili-soft)] disabled:opacity-60"
                  >
                    Batalkan
                  </button>
                </div>
              </div>

              {hasPaymentPhoto && (
                <details className="rounded-xl border border-subtle bg-canvas p-3.5">
                  <summary className="text-xs font-semibold text-forest">
                    Lihat Arsip Bukti Bayar QRIS
                  </summary>
                  <div className="product-photo-frame mt-3 overflow-hidden rounded-lg bg-surface p-1.5">
                    <img
                      src={selectedOrder.payment_proof_signed_url}
                      alt={`Arsip bukti bayar ${selectedOrder.order_code}`}
                      width="480"
                      height="360"
                      className="max-h-52 w-full rounded-md object-contain"
                    />
                  </div>
                </details>
              )}
            </div>
          )}

          {/* Stage 5: History (Completed or Cancelled) */}
          {isHistory && (
            <div className="space-y-4">
              <div
                className={`rounded-xl border p-4 text-xs leading-relaxed ${
                  selectedOrder.status === "selesai"
                    ? "border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] text-ink"
                    : "border-chili/40 bg-[var(--tint-chili-soft)] text-ink"
                }`}
              >
                <p className="font-semibold">
                  {selectedOrder.status === "selesai"
                    ? "Pesanan Selesai (Masuk Rekap Omzet)"
                    : "Pesanan Dibatalkan (Stok Dikembalikan)"}
                </p>
                <p className="mt-1 text-muted">
                  {selectedOrder.status === "selesai"
                    ? "Transaksi ini sudah tuntas dan tercatat dalam laporan penjualan CimoFood."
                    : selectedOrder.cancel_reason ||
                      "Pesanan dibatalkan dan stok varian produk sudah otomatis kembali."}
                </p>
                {selectedOrder.tracking_number && (
                  <p className="mt-1.5 font-semibold text-ink tabular-nums">
                    Nomor Resi: {selectedOrder.tracking_number}
                  </p>
                )}
              </div>

              {(hasPaymentPhoto || hasPackingPhoto) && (
                <div className="space-y-2.5">
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                    Arsip Dokumentasi Pesanan
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {hasPaymentPhoto && (
                      <div className="rounded-xl border border-subtle bg-canvas p-2.5 space-y-2">
                        <p className="text-[11px] font-semibold text-ink">
                          Bukti Bayar QRIS
                        </p>
                        <a
                          href={selectedOrder.payment_proof_signed_url}
                          target="_blank"
                          rel="noreferrer"
                          className="product-photo-frame block overflow-hidden rounded-lg bg-surface"
                        >
                          <img
                            src={selectedOrder.payment_proof_signed_url}
                            alt={`Arsip bukti bayar ${selectedOrder.order_code}`}
                            width="320"
                            height="240"
                            className="h-36 w-full object-contain"
                          />
                        </a>
                      </div>
                    )}
                    {hasPackingPhoto && (
                      <div className="rounded-xl border border-subtle bg-canvas p-2.5 space-y-2">
                        <p className="text-[11px] font-semibold text-ink">
                          Foto Packing 4 Lapis
                        </p>
                        <a
                          href={selectedOrder.packing_proof_signed_url}
                          target="_blank"
                          rel="noreferrer"
                          className="product-photo-frame block overflow-hidden rounded-lg bg-surface"
                        >
                          <img
                            src={selectedOrder.packing_proof_signed_url}
                            alt={`Arsip packing ${selectedOrder.order_code}`}
                            width="320"
                            height="240"
                            className="h-36 w-full object-contain"
                          />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* WhatsApp Contact */}
          <div className="border-t border-subtle pt-4">
            <a
              href={waShareUrl}
              target="_blank"
              rel="noreferrer"
              className="min-h-11 w-full inline-flex items-center justify-center gap-2 rounded-full border border-forest/50 bg-surface px-4 text-xs font-semibold text-forest transition-colors duration-150 hover:bg-sand"
            >
              <span>Hubungi Pembeli via WhatsApp</span>
            </a>
          </div>

          {/* Collapsible Manual Override Form */}
          <details className="rounded-xl border border-subtle bg-canvas p-3.5">
            <summary className="text-xs font-semibold text-muted transition-colors duration-150 hover:text-ink">
              Opsi Lanjutan: Edit Alamat, Ongkir, Resi, atau Koreksi Status
            </summary>
            <form
              onSubmit={onSaveOrder}
              className="mt-4 space-y-3.5 border-t border-subtle pt-3.5"
            >
              <div>
                <label
                  htmlFor="edit-address"
                  className="block text-xs font-semibold text-ink"
                >
                  Alamat / Titik COD
                </label>
                <textarea
                  id="edit-address"
                  rows={2}
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="mt-1 w-full rounded-md border border-subtle bg-surface p-2.5 text-sm text-ink transition-colors duration-150 focus:border-ink focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-notes"
                  className="block text-xs font-semibold text-ink"
                >
                  Catatan Pesanan
                </label>
                <input
                  id="edit-notes"
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Catatan tambahan COD atau pesanan Shopee"
                  className="mt-1 min-h-10 w-full rounded-md border border-subtle bg-surface px-3 text-sm text-ink transition-colors duration-150 focus:border-ink focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-shipping"
                    className="block text-xs font-semibold text-ink"
                  >
                    Ongkos Kirim (Rp)
                  </label>
                  <input
                    id="edit-shipping"
                    type="number"
                    min="0"
                    value={editShipping}
                    onChange={(e) => setEditShipping(e.target.value)}
                    className="mt-1 min-h-10 w-full rounded-md border border-subtle bg-surface px-3 text-sm text-ink tabular-nums transition-colors duration-150 focus:border-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-tracking"
                    className="block text-xs font-semibold text-ink"
                  >
                    Nomor Resi
                  </label>
                  <input
                    id="edit-tracking"
                    type="text"
                    value={editTracking}
                    onChange={(e) => setEditTracking(e.target.value)}
                    placeholder="Opsional untuk COD"
                    className="mt-1 min-h-10 w-full rounded-md border border-subtle bg-surface px-3 text-sm text-ink transition-colors duration-150 focus:border-ink focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-status"
                  className="block text-xs font-semibold text-ink"
                >
                  Koreksi Status Pesanan
                </label>
                <select
                  id="edit-status"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-md border border-subtle bg-surface px-3 text-sm text-ink transition-colors duration-150 focus:border-ink focus:outline-none"
                >
                  {!ADMIN_ORDER_STATUS_OPTIONS.includes(editStatus) &&
                    ORDER_STATUS_META[editStatus] && (
                      <option value={editStatus}>
                        {ORDER_STATUS_META[editStatus].label}
                      </option>
                    )}
                  {ADMIN_ORDER_STATUS_OPTIONS.map((key) => {
                    const needsPacking = key === "dikirim" && !hasPackingPhoto;
                    return (
                      <option key={key} value={key} disabled={needsPacking}>
                        {ORDER_STATUS_META[key]?.label || key}
                        {needsPacking ? " (Upload Foto Packing Dulu)" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <motion.button
                type="submit"
                disabled={savingOrder}
                {...getPressProps(reduceMotion, savingOrder)}
                className="min-h-11 w-full rounded-full bg-ink px-5 text-xs font-semibold text-canvas transition-opacity duration-150 hover:opacity-90 disabled:opacity-60"
              >
                {savingOrder ? "Menyimpan..." : "Simpan Perubahan Manual"}
              </motion.button>
            </form>
          </details>
        </div>
      </motion.aside>
    </div>
  );
}

export function AdminOrderDrawer(props) {
  return (
    <AnimatePresence>
      {props.selectedOrder && (
        <AdminOrderDrawerContent key="admin-order-drawer" {...props} />
      )}
    </AnimatePresence>
  );
}
