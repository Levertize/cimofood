"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { toast } from "sonner";
import { COURIERS, DEFAULT_QRIS_IMAGE_URL } from "@/lib/constants";
import {
  buildOrderConfirmationText,
  formatRupiah,
  getCourierLabel,
} from "@/lib/pricing";
import {
  TRANSITION,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";
import { upsertRecentOrder } from "@/lib/recent-orders";
import { SlidingRupiah } from "./motion/MotionPrimitives";
import { useCart } from "./CartProvider";

export function CheckoutView({ packingFee }) {
  const { items, hydrated, subtotal, updateQuantity, clearCart } = useCart();
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);
  const [listRef] = useAutoAnimate({
    duration: 220,
    easing: "ease-out",
  });

  const [customerName, setCustomerName] = useState("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState("");
  const [courier, setCourier] = useState(COURIERS[0].id);
  const [notes, setNotes] = useState("");
  const [referralCode, setReferralCode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdResult, setCreatedResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [popupBlocked, setPopupBlocked] = useState(false);

  const totalCount = items.reduce((sum, it) => sum + it.quantity, 0);
  const totalWeightGrams = items.reduce(
    (sum, it) => sum + Number(it.weightGrams || 250) * it.quantity,
    0
  );
  const isOutOfTown = courier === "Luar Kota via Shopee";

  async function handleSubmit(e) {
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
          notes: notes.trim(),
          referralCode,
          items: items.map((it) => ({
            variantId: it.variantId,
            quantity: it.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan pesanan.");
      }

      upsertRecentOrder(data.order, "whatsapp_qris");
      setCreatedResult(data);
      clearCart(true);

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
      toast.error(err.message || "Gagal menyimpan pesanan.");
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

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-muted">
        Memuat keranjang belanja...
      </div>
    );
  }

  if (createdResult?.order) {
    const { order, whatsappUrl, paymentInfo } = createdResult;
    const messageText = buildOrderConfirmationText(order);
    const qrisUrl = paymentInfo?.qris_image_url || DEFAULT_QRIS_IMAGE_URL;
    const trackUrl = `/cek-pesanan?code=${encodeURIComponent(
      order.order_code
    )}&wa=${encodeURIComponent(order.customer_whatsapp)}`;

    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={TRANSITION.reveal}
          className="rounded-2xl border border-forest bg-surface p-6 sm:p-8 space-y-6"
        >
          <div>
            <span className="inline-flex rounded-full bg-amber-bg px-3 py-1 text-xs font-semibold text-white">
              Tercatat sebagai Pesanan Pending
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold text-ink">
              Kode Pesanan:{" "}
              <span className="tabular-nums">{order.order_code}</span>
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Pesanan sudah masuk ke dashboard admin dan tersimpan di perangkat
              kamu. Lanjutkan percakapan di WhatsApp untuk memastikan stok,
              titik COD, atau ongkir pengiriman via Shopee.
            </p>
          </div>

          {popupBlocked && whatsappUrl && (
            <div
              role="alert"
              className="rounded-xl border border-amber-bg bg-sand p-4 text-xs text-ink"
            >
              Browser menahan jendela baru WhatsApp. Klik tombol{" "}
              <strong>Buka WhatsApp Admin Sekarang</strong> di bawah untuk
              mengirim pesan otomatisnya.
            </div>
          )}

          <div className="rounded-xl border border-subtle bg-canvas p-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-muted">Penerima</span>
              <span className="font-semibold text-ink text-right">
                {order.customer_name} ({order.customer_whatsapp})
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted">Pengantaran</span>
              <span className="font-semibold text-ink text-right">
                {getCourierLabel(order.courier)}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-t border-subtle pt-2.5">
              <span className="text-muted">Subtotal + Packing</span>
              <span className="font-bold text-ink tabular-nums">
                {formatRupiah(order.total_amount)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="min-h-11 inline-flex items-center justify-center rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-white hover:opacity-95"
              >
                Buka WhatsApp Admin Sekarang
              </a>
            ) : (
              <button
                type="button"
                onClick={() => handleCopyText(messageText)}
                className="min-h-11 inline-flex items-center justify-center rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-white hover:opacity-95"
              >
                {copied
                  ? "Pesan WA Tersalin"
                  : "Salin Pesan WA (Nomor Admin Belum Diisi)"}
              </button>
            )}

            <Link
              href={trackUrl}
              className="min-h-11 inline-flex items-center justify-center rounded-full border border-control bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-sand"
            >
              Pantau Status &amp; QRIS di Cek Pesanan
            </Link>
          </div>

          <div className="rounded-xl border border-subtle bg-sand p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-ink">
              Pembayaran QRIS TOKO ANDREAS
            </h2>
            <p className="text-xs leading-relaxed text-muted">
              Setelah admin mengonfirmasi stok dan total di WhatsApp, pembayaran
              dapat dilakukan lewat QRIS resmi berikut (untuk area dekat bisa
              juga COD bayar tunai).
            </p>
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
              <div className="space-y-2 text-xs text-muted">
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
              </div>
            </div>
          </div>

          <div className="border-t border-subtle pt-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink">
                Pratinjau Pesan Otomatis WhatsApp:
              </p>
              <button
                type="button"
                onClick={() => handleCopyText(messageText)}
                className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
              >
                {copied ? "Tersalin" : "Salin Teks"}
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-lg border border-subtle bg-canvas p-3 text-xs text-muted">
              {messageText}
            </pre>
          </div>
        </motion.div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-subtle bg-surface p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-ink">
            Keranjang Belanja Kosong
          </h1>
          <p className="mt-2 text-sm text-muted">
            Pilih varian rasa dan ukuran Cimoring di katalog dulu, lalu kamu
            bisa langsung tanya stok via WhatsApp atau kumpulkan di keranjang.
          </p>
          <Link
            href="/katalog"
            className="mt-5 inline-flex min-h-11 items-center rounded-full bg-chili px-6 text-sm font-semibold text-white hover:bg-chili-hover"
          >
            Pilih Produk di Katalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 space-y-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">
            Konfirmasi Pesanan via WhatsApp
          </h1>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Lengkapi data singkat dan metode pengantaran. Pesanan langsung
            tercatat sebagai Pending di admin dan diteruskan ke WhatsApp.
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

          <section className="rounded-2xl border border-subtle bg-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-subtle pb-3">
              <h2 className="font-display text-xl font-bold text-ink">
                1. Data Pembeli &amp; Pengantaran
              </h2>
              <span className="text-xs font-semibold text-muted">
                Ringkas &amp; cepat
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="customer-name"
                  className="block text-sm font-semibold text-ink"
                >
                  Nama Pembeli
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
                  Nomor WhatsApp Aktif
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
                        onChange={() => setCourier(option.id)}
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
                      ? "Misal: kota tujuan & cek ongkir Shopee"
                      : "Misal: patokan COD dekat kampus UMP"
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
                2. Daftar Produk ({totalCount} item)
              </h2>
              <span className="text-xs font-semibold text-muted tabular-nums">
                Total {(totalWeightGrams / 1000).toFixed(2)} kg
              </span>
            </div>

            <ul ref={listRef} className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.variantId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-subtle bg-canvas p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={
                        item.imageUrl || "/placeholders/product-placeholder.svg"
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
                      <p className="mt-0.5 text-xs font-semibold text-ink tabular-nums">
                        {formatRupiah(item.sellPrice * item.quantity)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <motion.button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.variantId, item.quantity - 1)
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
                      onClick={() =>
                        updateQuantity(item.variantId, item.quantity + 1)
                      }
                      aria-label={`Tambah ${item.productName}`}
                      {...pressProps}
                      className="min-h-11 min-w-11 rounded-md border border-control bg-surface text-sm font-semibold text-ink hover:bg-sand transition-colors"
                    >
                      +
                    </motion.button>
                  </div>
                </li>
              ))}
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
              <dt className="text-muted">Pembayaran</dt>
              <dd className="font-semibold text-forest text-right">
                Konfirmasi WA &amp; QRIS
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-subtle pt-3 text-base">
              <dt className="font-bold text-ink">
                {isOutOfTown
                  ? "Estimasi (Belum Ongkir)"
                  : "Estimasi Total"}
              </dt>
              <dd className="font-bold text-ink">
                <SlidingRupiah amount={subtotal + packingFee} />
              </dd>
            </div>
          </dl>

          <div
            role="status"
            className="rounded-xl border border-amber-bg bg-surface p-3.5 text-xs leading-relaxed text-ink"
          >
            <p className="font-semibold">
              Produk akan ditanyakan melalui WhatsApp.
            </p>
            <p className="mt-1 text-muted">
              Menekan tombol di bawah langsung mencatat pesanan sebagai Pending
              di admin dan membuka chat WA dengan pesan otomatis{" "}
              <em>&ldquo;Apakah produk ini masih ada?&rdquo;</em>.
            </p>
          </div>

          <motion.button
            type="submit"
            disabled={submitting}
            {...getPressProps(reduceMotion, submitting)}
            className="min-h-12 w-full rounded-full bg-chili px-6 py-3 text-sm font-semibold text-white hover:bg-chili-hover transition-colors disabled:opacity-60"
          >
            {submitting
              ? "Mencatat & Membuka WhatsApp..."
              : "Konfirmasi & Lanjut ke WhatsApp"}
          </motion.button>
        </aside>
      </form>
    </div>
  );
}
