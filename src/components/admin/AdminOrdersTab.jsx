"use client";

import { motion } from "motion/react";
import { ORDER_STATUS_META, isUnpaidOrderStatus } from "@/lib/constants";
import {
  formatRupiah,
  getCourierLabel,
  getPaymentMethodLabel,
} from "@/lib/pricing";
import { getPressProps, useSafeReducedMotion } from "@/lib/motion-tokens";
import { OrderCountdown } from "../OrderCountdown";

const ORDER_TABS = [
  { id: "belum_bayar", label: "Belum Bayar" },
  { id: "verifikasi", label: "Cek Bukti Bayar" },
  { id: "dikemas", label: "Perlu Dikemas" },
  { id: "dikirim", label: "Dikirim" },
  { id: "riwayat", label: "Riwayat" },
  { id: "semua", label: "Semua" },
];

const HISTORY_SUBFILTERS = [
  { id: "semua", label: "Semua Riwayat" },
  { id: "selesai", label: "Selesai" },
  { id: "dibatalkan", label: "Dibatalkan" },
];

function getOrderToneBadgeClass(tone) {
  if (tone === "green") return "bg-forest text-white";
  if (tone === "forest-soft") {
    return "border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] text-[var(--tint-forest-ink)]";
  }
  if (tone === "ink") return "bg-ink text-canvas";
  if (tone === "red") return "bg-chili text-white";
  return "bg-amber-bg text-white";
}

function formatOrderDate(createdAt) {
  if (!createdAt) return "-";
  try {
    return new Date(createdAt).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return "-";
  }
}

function getTabHeading(orderFilter, count) {
  if (orderFilter === "belum_bayar") return `Belum Bayar (${count})`;
  if (orderFilter === "verifikasi") return `Cek Bukti Bayar (${count})`;
  if (orderFilter === "dikemas") return `Perlu Dikemas 4 Lapis (${count})`;
  if (orderFilter === "dikirim") return `Sedang Dikirim (${count})`;
  if (orderFilter === "riwayat") return `Riwayat Pesanan (${count})`;
  return `Semua Pesanan (${count})`;
}

function getEmptyStateCopy(orderFilter) {
  if (orderFilter === "belum_bayar") {
    return {
      title: "Tidak ada pesanan yang menunggu pembayaran QRIS.",
      desc: "Pesanan QRIS yang belum dibayar akan tampil di sini bersama batas waktu 24 jam.",
    };
  }
  if (orderFilter === "verifikasi") {
    return {
      title: "Belum ada bukti pembayaran QRIS yang menunggu verifikasi.",
      desc: "Begitu pembeli mengunggah foto bukti bayar QRIS, pesanan otomatis masuk ke tab ini.",
    };
  }
  if (orderFilter === "dikemas") {
    return {
      title: "Belum ada pesanan yang menunggu pengemasan 4 lapis.",
      desc: "Pesanan COD tunai dan QRIS yang sudah diverifikasi akan masuk ke sini untuk dikemas dan difoto.",
    };
  }
  if (orderFilter === "dikirim") {
    return {
      title: "Belum ada pesanan yang sedang dalam pengiriman.",
      desc: "Pesanan yang sudah difoto packing 4 lapis dan ditandai kirim akan tampil di sini.",
    };
  }
  if (orderFilter === "riwayat") {
    return {
      title: "Belum ada riwayat pesanan selesai atau dibatalkan.",
      desc: "Pesanan yang Selesai atau Dibatalkan tersimpan otomatis di Riwayat.",
    };
  }
  return {
    title: "Belum ada pesanan tercatat.",
    desc: "Cek tab tahap lain atau tunggu pesanan baru masuk dari halaman katalog.",
  };
}

export function AdminOrdersTab({
  filteredOrders = [],
  orderCounts = {},
  orderFilter,
  setOrderFilter,
  historyFilter,
  setHistoryFilter,
  orderSearch = "",
  setOrderSearch,
  quickUpdatingId,
  onQuickUpdateStatus,
  onOpenOrderDrawer,
}) {
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);
  const hasUrgent =
    (orderCounts.verifikasi ?? 0) > 0 || (orderCounts.dikemas ?? 0) > 0;
  const trimmedSearch = String(orderSearch || "").trim();
  const emptyCopy = getEmptyStateCopy(orderFilter);

  return (
    <section className="space-y-4">
      {hasUrgent && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-bg/35 bg-sand px-4 py-3 text-xs sm:text-sm"
        >
          <div className="flex flex-wrap items-center gap-2 font-medium text-ink">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full bg-amber-bg"
            />
            <p className="leading-snug">
              <span className="font-semibold">Perlu tindakan admin:</span>{" "}
              {orderCounts.verifikasi > 0 && (
                <span className="font-semibold text-chili-hover tabular-nums">
                  {orderCounts.verifikasi} bukti bayar menunggu verifikasi
                </span>
              )}
              {orderCounts.verifikasi > 0 && orderCounts.dikemas > 0 && (
                <span className="mx-1.5 text-muted">·</span>
              )}
              {orderCounts.dikemas > 0 && (
                <span className="font-semibold text-forest tabular-nums">
                  {orderCounts.dikemas} pesanan perlu dikemas 4 lapis
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {orderCounts.verifikasi > 0 && orderFilter !== "verifikasi" && (
              <motion.button
                type="button"
                onClick={() => setOrderFilter("verifikasi")}
                {...pressProps}
                className="min-h-9 rounded-full bg-chili px-3.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-chili-hover"
              >
                Buka Cek Bukti Bayar
              </motion.button>
            )}
            {orderCounts.dikemas > 0 && orderFilter !== "dikemas" && (
              <motion.button
                type="button"
                onClick={() => setOrderFilter("dikemas")}
                {...pressProps}
                className="min-h-9 rounded-full bg-forest px-3.5 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95"
              >
                Buka Perlu Dikemas
              </motion.button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink tabular-nums sm:text-[26px]">
            {getTabHeading(orderFilter, filteredOrders.length)}
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-[13px]">
            Verifikasi bukti QRIS, unggah foto packing 4 lapis sebelum kirim, dan
            pantau batas bayar 24 jam.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <label htmlFor="admin-order-search" className="sr-only">
            Cari kode pesanan, nama pembeli, atau nomor WhatsApp
          </label>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          >
            <circle
              cx="9"
              cy="9"
              r="5.75"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="m13.5 13.5 3.25 3.25"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <input
            id="admin-order-search"
            type="text"
            inputMode="search"
            value={orderSearch}
            onChange={(e) => setOrderSearch(e.target.value)}
            placeholder="Cari kode pesanan, nama, atau WA..."
            className="min-h-10 w-full rounded-full border border-subtle bg-surface pl-10 pr-9 text-sm text-ink placeholder:text-muted/80 transition-colors duration-150 focus:border-ink focus:outline-none"
          />
          {orderSearch && (
            <button
              type="button"
              onClick={() => setOrderSearch("")}
              aria-label="Hapus pencarian"
              className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-sm font-semibold text-muted transition-colors duration-150 hover:bg-sand hover:text-ink"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        <div
          role="tablist"
          aria-label="Filter tahap pesanan"
          className="rail-scroll -mx-1 flex items-center gap-2 overflow-x-auto px-1 py-0.5"
        >
          {ORDER_TABS.map((t) => {
            const count = orderCounts[t.id] ?? 0;
            const active = orderFilter === t.id;
            const isUrgent =
              (t.id === "verifikasi" || t.id === "dikemas") && count > 0;

            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setOrderFilter(t.id)}
                className={`min-h-10 shrink-0 inline-flex items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-colors duration-150 ${
                  active
                    ? "border-ink bg-ink text-canvas"
                    : "border-subtle bg-surface text-ink hover:border-control/60 hover:bg-sand"
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                    active
                      ? "bg-canvas text-ink"
                      : isUrgent
                      ? "bg-chili text-white"
                      : "bg-sand text-muted"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {orderFilter === "riwayat" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted">
              Filter Riwayat:
            </span>
            {HISTORY_SUBFILTERS.map((sub) => {
              const active = historyFilter === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setHistoryFilter(sub.id)}
                  className={`min-h-9 rounded-full border px-3.5 text-xs font-semibold transition-colors duration-150 ${
                    active
                      ? "border-forest bg-forest text-white"
                      : "border-subtle bg-surface text-ink hover:bg-sand"
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-subtle bg-surface px-6 py-10 text-center">
          <p className="font-display text-lg font-semibold text-ink">
            {trimmedSearch
              ? `Tidak ada pesanan yang cocok dengan "${trimmedSearch}".`
              : emptyCopy.title}
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted sm:text-sm">
            {trimmedSearch
              ? "Periksa ejaan kode pesanan, nama pembeli, nomor WA, atau coba lihat tab Semua Pesanan."
              : emptyCopy.desc}
          </p>
          {trimmedSearch && (
            <button
              type="button"
              onClick={() => setOrderSearch("")}
              className="mt-4 min-h-10 rounded-full border border-subtle bg-canvas px-4 text-xs font-semibold text-ink transition-colors duration-150 hover:border-ink/40 hover:bg-sand"
            >
              Reset Pencarian
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-subtle bg-surface md:block">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="border-b border-subtle bg-sand/60 text-[11px] font-semibold uppercase tracking-[0.04em] text-muted">
                <tr>
                  <th className="px-4 py-3">Kode &amp; Tanggal</th>
                  <th className="px-4 py-3">Pembeli &amp; Pengantaran</th>
                  <th className="px-4 py-3">Rincian Item</th>
                  <th className="px-4 py-3">Total + Ongkir</th>
                  <th className="px-4 py-3">Status &amp; Bukti</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {filteredOrders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status] || {
                    shortLabel: order.status,
                    tone: "amber",
                  };
                  const isUnpaid = isUnpaidOrderStatus(order.status);
                  const isVerifying = order.status === "verifikasi_bayar";
                  const isPacking =
                    order.status === "dikemas" || order.status === "dibayar";
                  const isShipped = order.status === "dikirim";
                  const hasPackingPhoto = Boolean(
                    order.packing_proof_signed_url
                  );
                  const busy = quickUpdatingId === order.id;

                  return (
                    <tr
                      key={order.id}
                      className="transition-colors duration-150 hover:bg-canvas/80"
                    >
                      <td className="px-4 py-3.5 align-top space-y-1.5">
                        <p className="font-semibold text-ink tabular-nums">
                          {order.order_code}
                        </p>
                        <p className="text-xs text-muted tabular-nums">
                          {formatOrderDate(order.created_at)}
                        </p>
                        {isUnpaid && order.payment_method !== "cod_tunai" && (
                          <div className="pt-0.5">
                            <OrderCountdown
                              expiresAt={order.payment_expires_at}
                              createdAt={order.created_at}
                              compact
                            />
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top space-y-1">
                        <p className="font-semibold text-ink">
                          {order.customer_name}
                        </p>
                        <p className="text-xs text-muted tabular-nums">
                          WA: {order.customer_whatsapp}
                        </p>
                        <p className="text-xs font-medium text-forest">
                          {getCourierLabel(order.courier)}
                        </p>
                        <span className="inline-flex rounded-md border border-subtle bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink">
                          {getPaymentMethodLabel(order.payment_method)}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <ul className="space-y-1 text-xs text-ink">
                          {(order.items || []).map((it, idx) => (
                            <li key={it.id || idx} className="leading-snug">
                              <span>{it.product_name}</span>{" "}
                              <span className="text-muted">
                                ({it.size_label})
                              </span>{" "}
                              <span className="font-semibold tabular-nums">
                                x{it.quantity}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>

                      <td className="px-4 py-3.5 align-top tabular-nums">
                        <p className="font-semibold text-ink">
                          {formatRupiah(order.total_amount)}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          Ongkir: {formatRupiah(order.shipping_cost)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top space-y-1.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getOrderToneBadgeClass(
                            meta.tone
                          )}`}
                        >
                          {meta.shortLabel}
                        </span>

                        <div className="space-y-0.5 text-[11px]">
                          {order.payment_proof_signed_url && (
                            <p className="font-medium text-forest">
                              Bukti bayar masuk
                            </p>
                          )}
                          {hasPackingPhoto ? (
                            <p className="font-medium text-forest">
                              Foto packing siap
                            </p>
                          ) : (
                            isPacking && (
                              <p className="font-medium text-amber-ink">
                                Belum foto packing
                              </p>
                            )
                          )}
                          {order.tracking_number && (
                            <p className="text-muted tabular-nums">
                              Resi: {order.tracking_number}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {isVerifying && (
                            <motion.button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                onQuickUpdateStatus(order, "dikemas")
                              }
                              {...getPressProps(reduceMotion, busy)}
                              className="min-h-10 rounded-full bg-forest px-3.5 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95 disabled:opacity-50"
                            >
                              {busy ? "Menyimpan..." : "Terima Bayar & Kemas"}
                            </motion.button>
                          )}

                          {isPacking &&
                            (hasPackingPhoto ? (
                              <motion.button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  onQuickUpdateStatus(order, "dikirim")
                                }
                                {...getPressProps(reduceMotion, busy)}
                                className="min-h-10 rounded-full bg-forest px-3.5 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95 disabled:opacity-50"
                              >
                                {busy ? "Menyimpan..." : "Kirim Pesanan"}
                              </motion.button>
                            ) : (
                              <motion.button
                                type="button"
                                onClick={() => onOpenOrderDrawer(order)}
                                {...pressProps}
                                className="min-h-10 rounded-full bg-amber-bg px-3.5 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95"
                              >
                                Upload Foto Packing
                              </motion.button>
                            ))}

                          {isShipped && (
                            <motion.button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                onQuickUpdateStatus(order, "selesai")
                              }
                              {...getPressProps(reduceMotion, busy)}
                              className="min-h-10 rounded-full bg-forest px-3.5 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95 disabled:opacity-50"
                            >
                              {busy ? "Menyimpan..." : "Tandai Selesai"}
                            </motion.button>
                          )}

                          <button
                            type="button"
                            onClick={() => onOpenOrderDrawer(order)}
                            className="min-h-10 rounded-full border border-subtle bg-canvas px-3.5 text-xs font-semibold text-ink transition-colors duration-150 hover:border-ink/40 hover:bg-sand"
                          >
                            Detail
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {filteredOrders.map((order) => {
              const meta = ORDER_STATUS_META[order.status] || {
                shortLabel: order.status,
                tone: "amber",
              };
              const isUnpaid = isUnpaidOrderStatus(order.status);
              const isVerifying = order.status === "verifikasi_bayar";
              const isPacking =
                order.status === "dikemas" || order.status === "dibayar";
              const isShipped = order.status === "dikirim";
              const hasPackingPhoto = Boolean(order.packing_proof_signed_url);
              const busy = quickUpdatingId === order.id;

              const hasProofIndicators =
                Boolean(order.payment_proof_signed_url) ||
                hasPackingPhoto ||
                isPacking ||
                Boolean(order.tracking_number);

              return (
                <article
                  key={order.id}
                  className="rounded-2xl border border-subtle bg-surface p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-base font-semibold text-ink tabular-nums">
                        {order.order_code}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                        {formatOrderDate(order.created_at)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getOrderToneBadgeClass(
                        meta.tone
                      )}`}
                    >
                      {meta.shortLabel}
                    </span>
                  </div>

                  {isUnpaid && order.payment_method !== "cod_tunai" && (
                    <div>
                      <OrderCountdown
                        expiresAt={order.payment_expires_at}
                        createdAt={order.created_at}
                        compact
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">
                        {order.customer_name}
                      </p>
                      <p className="text-muted tabular-nums">
                        WA: {order.customer_whatsapp}
                      </p>
                      <p className="mt-0.5 font-medium text-forest">
                        {getCourierLabel(order.courier)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md border border-subtle bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink">
                      {getPaymentMethodLabel(order.payment_method)}
                    </span>
                  </div>

                  <div className="rounded-xl border border-subtle bg-canvas px-3 py-2.5 space-y-2">
                    <ul className="space-y-1 text-xs text-ink">
                      {(order.items || []).map((it, idx) => (
                        <li
                          key={it.id || idx}
                          className="flex items-baseline justify-between gap-2"
                        >
                          <span className="min-w-0">
                            {it.product_name}{" "}
                            <span className="text-muted">({it.size_label})</span>
                          </span>
                          <span className="shrink-0 font-semibold tabular-nums">
                            x{it.quantity}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex items-baseline justify-between gap-2 border-t border-subtle pt-2 tabular-nums">
                      <span className="text-[11px] text-muted">
                        Ongkir: {formatRupiah(order.shipping_cost)}
                      </span>
                      <span className="text-sm font-bold text-ink">
                        {formatRupiah(order.total_amount)}
                      </span>
                    </div>
                  </div>

                  {hasProofIndicators && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                      {order.payment_proof_signed_url && (
                        <span className="font-medium text-forest">
                          Bukti bayar masuk
                        </span>
                      )}
                      {hasPackingPhoto ? (
                        <span className="font-medium text-forest">
                          Foto packing siap
                        </span>
                      ) : (
                        isPacking && (
                          <span className="font-medium text-amber-ink">
                            Belum foto packing
                          </span>
                        )
                      )}
                      {order.tracking_number && (
                        <span className="text-muted tabular-nums">
                          Resi: {order.tracking_number}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-0.5">
                    {isVerifying && (
                      <motion.button
                        type="button"
                        disabled={busy}
                        onClick={() => onQuickUpdateStatus(order, "dikemas")}
                        {...getPressProps(reduceMotion, busy)}
                        className="min-h-11 flex-1 rounded-full bg-forest px-3.5 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95 disabled:opacity-50"
                      >
                        {busy ? "Menyimpan..." : "Terima Bayar & Kemas"}
                      </motion.button>
                    )}

                    {isPacking &&
                      (hasPackingPhoto ? (
                        <motion.button
                          type="button"
                          disabled={busy}
                          onClick={() => onQuickUpdateStatus(order, "dikirim")}
                          {...getPressProps(reduceMotion, busy)}
                          className="min-h-11 flex-1 rounded-full bg-forest px-3.5 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95 disabled:opacity-50"
                        >
                          {busy ? "Menyimpan..." : "Kirim Pesanan"}
                        </motion.button>
                      ) : (
                        <motion.button
                          type="button"
                          onClick={() => onOpenOrderDrawer(order)}
                          {...pressProps}
                          className="min-h-11 flex-1 rounded-full bg-amber-bg px-3.5 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95"
                        >
                          Upload Foto Packing
                        </motion.button>
                      ))}

                    {isShipped && (
                      <motion.button
                        type="button"
                        disabled={busy}
                        onClick={() => onQuickUpdateStatus(order, "selesai")}
                        {...getPressProps(reduceMotion, busy)}
                        className="min-h-11 flex-1 rounded-full bg-forest px-3.5 text-xs font-semibold text-white transition-opacity duration-150 hover:opacity-95 disabled:opacity-50"
                      >
                        {busy ? "Menyimpan..." : "Tandai Selesai"}
                      </motion.button>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenOrderDrawer(order)}
                      className={`min-h-11 rounded-full border border-subtle bg-canvas px-4 text-xs font-semibold text-ink transition-colors duration-150 hover:border-ink/40 hover:bg-sand ${
                        !isVerifying && !isPacking && !isShipped ? "flex-1" : ""
                      }`}
                    >
                      Detail
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
