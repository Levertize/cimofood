"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  Check,
  Copy,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Send,
} from "lucide-react";

function InstagramIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}
import { BRAND, FLAVORS, PACK_SIZES } from "@/data/cimoring";
import {
  buildWhatsAppDraft,
  buildWhatsAppUrl,
  formatRupiah,
} from "@/lib/whatsapp";

export default function WhatsAppBuilder({
  selectedFlavorIds,
  onToggleFlavor,
  highlightPulse,
}) {
  const [sizeId, setSizeId] = useState("200g");
  const [quantity, setQuantity] = useState(2);
  const [customerName, setCustomerName] = useState("");
  const [codNote, setCodNote] = useState("");
  const [copied, setCopied] = useState(false);

  const selectedPack =
    PACK_SIZES.find((item) => item.id === sizeId) ?? PACK_SIZES[1];
  const estimatedTotal = selectedPack.price * quantity;

  const draftMessage = useMemo(
    () =>
      buildWhatsAppDraft({
        selectedFlavorIds,
        sizeId,
        quantity,
        customerName,
        codNote,
      }),
    [selectedFlavorIds, sizeId, quantity, customerName, codNote]
  );

  const waUrl = useMemo(() => buildWhatsAppUrl(draftMessage), [draftMessage]);

  const handleCopyDraft = async () => {
    try {
      await navigator.clipboard.writeText(draftMessage);
      setCopied(true);
      toast.success("Draft pesan WA berhasil disalin!");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Gagal menyalin otomatis. Kamu bisa langsung klik tombol WhatsApp.");
    }
  };

  return (
    <section
      id="kontak"
      className="relative z-10 mx-auto max-w-7xl scroll-mt-24 px-4 pt-14 pb-20 sm:px-6 lg:px-8 lg:pt-20 lg:pb-28"
    >
      <div className="relative mb-10 text-center">
        {/* Comic Impact Sparks triggered when snipped coupons hit the badge */}
        <div
          id="kontak-sparks"
          aria-hidden="true"
          className="pointer-events-none absolute -top-7 left-1/2 z-30 flex -translate-x-1/2 items-center gap-6 opacity-0"
        >
          <span className="h-4 w-1.5 -rotate-35 rounded-full border border-[#1c1710] bg-[#ffe14d]" />
          <span className="h-5 w-1.5 -rotate-12 rounded-full border border-[#1c1710] bg-[#ff6b35]" />
          <span className="h-3.5 w-3.5 rotate-45 border-2 border-[#1c1710] bg-[#fffdf5]" />
          <span className="h-5 w-1.5 rotate-12 rounded-full border border-[#1c1710] bg-[#ff6b35]" />
          <span className="h-4 w-1.5 rotate-35 rounded-full border border-[#1c1710] bg-[#ffe14d]" />
        </div>

        <span
          id="kontak-badge"
          className="font-display inline-flex items-center gap-1.5 rounded-full border-[3px] border-[#1c1710] bg-[#ffe14d] px-4 py-1.5 text-xs font-black text-[#1c1710] shadow-[4px_4px_0_#1c1710] will-change-transform"
        >
          <MessageCircle className="h-3.5 w-3.5" strokeWidth={2.6} />
          KONTAK & TANYA STOK WHATSAPP
        </span>
        <h2
          id="kontak-heading"
          className="font-display mt-4 flex flex-wrap items-center justify-center gap-x-[0.28em] gap-y-1 text-3xl leading-[1.08] font-black tracking-tight text-white sm:text-5xl"
        >
          {["Susun", "Draft,", "Cek", "Stok", "di", "WA."].map((word) => (
            <span
              key={word}
              className="kontak-word inline-block will-change-transform"
            >
              {word}
            </span>
          ))}
        </h2>
        <p
          id="kontak-sub"
          className="mx-auto mt-3 max-w-2xl text-sm font-medium text-[#dbe4ff] will-change-transform sm:text-base"
        >
          Pilih rasa dan ukuran kemasan di bawah ini. Pesan pre-order plus
          pertanyaan ketersediaan stok akan otomatis tersusun rapi—tinggal kirim
          ke WhatsApp Admin.
        </p>
      </div>

      {/* Price Strip Ledger */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        {PACK_SIZES.map((pack) => {
          const active = sizeId === pack.id;
          return (
            <button
              key={pack.id}
              type="button"
              onClick={() => setSizeId(pack.id)}
              aria-pressed={active}
              className={`brutal-panel cursor-pointer rounded-2xl p-5 text-left text-[#1c1710] transition-transform duration-150 ${
                active
                  ? "-translate-y-1 bg-[#ffe14d]"
                  : "bg-[#fffdf5] hover:-translate-y-0.5"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full border-2 border-[#1c1710] bg-[#1c1710] px-2.5 py-0.5 text-[11px] font-bold text-[#ffe14d]">
                  {pack.badge}
                </span>
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1c1710] ${
                    active ? "bg-[#1c1710] text-[#ffe14d]" : "bg-transparent"
                  }`}
                >
                  {active && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-display text-2xl font-black">
                  {pack.weight}
                </span>
                <span className="font-display tabular-nums text-2xl font-black text-[#1d3fd6]">
                  {pack.shortPrice}
                </span>
              </div>
              <p className="font-display mt-1.5 text-[11px] font-normal leading-[1.55] text-[#4a4237]">
                {pack.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Main Split Builder */}
      <motion.div
        animate={
          highlightPulse
            ? { scale: [1, 1.012, 1] }
            : { scale: 1 }
        }
        transition={{ duration: 0.35 }}
        className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8"
      >
        {/* Left: Form Controls */}
        <div className="brutal-card-lg rounded-2xl bg-[#fffdf5] p-5 text-[#1c1710] sm:p-7 lg:col-span-7">
          <div>
            <label className="font-display block text-xs font-black uppercase tracking-wide text-[#1c1710]">
              1. Pilih Varian Rasa (Bisa lebih dari satu)
            </label>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {FLAVORS.map((flavor) => {
                const selected = selectedFlavorIds.includes(flavor.id);
                return (
                  <button
                    key={flavor.id}
                    type="button"
                    onClick={() => onToggleFlavor(flavor.id)}
                    aria-pressed={selected}
                    className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-[3px] border-[#1c1710] px-3.5 py-2 text-xs font-extrabold transition-all sm:text-sm ${
                      selected
                        ? "bg-[#ffe14d] text-[#1c1710] shadow-[4px_4px_0_#1c1710]"
                        : "bg-white text-[#1c1710] hover:bg-[#f6f1e4]"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border-2 border-[#1c1710]"
                      style={{ backgroundColor: flavor.wheelColor }}
                    />
                    <span>{flavor.name}</span>
                    {selected && (
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="font-display block text-xs font-black uppercase tracking-wide text-[#1c1710]">
                2. Perkiraan Jumlah Bungkus
              </label>
              <div className="mt-2.5 inline-flex items-center gap-3 rounded-xl border-[3px] border-[#1c1710] bg-white p-1.5 shadow-[4px_4px_0_#1c1710]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Kurangi jumlah bungkus"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border-2 border-[#1c1710] bg-[#ffe14d] text-[#1c1710] active:translate-y-0.5"
                >
                  <Minus className="h-4 w-4" strokeWidth={3} />
                </button>
                <span className="font-display tabular-nums min-w-[3.5rem] text-center text-lg font-black">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                  aria-label="Tambah jumlah bungkus"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border-2 border-[#1c1710] bg-[#ff6b35] text-[#1c1710] active:translate-y-0.5"
                >
                  <Plus className="h-4 w-4" strokeWidth={3} />
                </button>
              </div>
              <p className="tabular-nums mt-2 text-xs font-bold text-[#4a4237]">
                Estimasi: {formatRupiah(estimatedTotal)} ({selectedPack.weight} ×{" "}
                {quantity})
              </p>
            </div>

            <div>
              <label
                htmlFor="wa-customer-name"
                className="font-display block text-xs font-black uppercase tracking-wide text-[#1c1710]"
              >
                3. Nama Kamu (Opsional)
              </label>
              <input
                id="wa-customer-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Mis. Hilmy / Dita"
                className="mt-2.5 h-12 w-full rounded-xl border-[3px] border-[#1c1710] bg-white px-4 text-sm font-semibold text-[#1c1710] placeholder:text-[#7c7265] shadow-[4px_4px_0_#1c1710]"
              />
            </div>
          </div>

          <div className="mt-5">
            <label
              htmlFor="wa-cod-note"
              className="font-display block text-xs font-black uppercase tracking-wide text-[#1c1710]"
            >
              4. Catatan Lokasi COD / Jadwal (Opsional)
            </label>
            <div className="relative mt-2.5">
              <MapPin
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#1d3fd6]"
                strokeWidth={2.5}
              />
              <input
                id="wa-cod-note"
                type="text"
                value={codNote}
                onChange={(e) => setCodNote(e.target.value)}
                placeholder="Mis. Area Kampus UMP / sore hari"
                className="h-12 w-full rounded-xl border-[3px] border-[#1c1710] bg-white pr-4 pl-10 text-sm font-semibold text-[#1c1710] placeholder:text-[#7c7265] shadow-[4px_4px_0_#1c1710]"
              />
            </div>
          </div>

          {/* Direct Contact Info Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-dashed border-[#1c1710]/30 pt-5 text-xs font-bold text-[#1c1710]">
            <span>Admin WA: {BRAND.whatsappDisplay}</span>
            <a
              href={BRAND.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1c1710] bg-[#ffe14d] px-3 py-1.5 font-extrabold text-[#1c1710] hover:bg-[#ff6b35]"
            >
              <InstagramIcon className="h-3.5 w-3.5" />
              <span>{BRAND.instagramHandle}</span>
            </a>
          </div>
        </div>

        {/* Right: Live WhatsApp Preview & Direct Redirect */}
        <div className="brutal-card-lg rounded-2xl bg-[#1c1710] p-5 text-[#fffdf5] sm:p-7 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b-2 border-white/15 pb-4">
            <div>
              <div className="font-display text-sm font-black text-[#ffe14d]">
                Pratinjau Draft WhatsApp
              </div>
              <div className="text-xs font-medium text-[#cbd5e1]">
                Admin CimoFood • {BRAND.whatsappDisplay}
              </div>
            </div>
            <span className="rounded-full border-2 border-[#ffe14d] bg-[#14532d] px-2.5 py-0.5 text-[11px] font-bold text-[#dcfce7]">
              COD Purwokerto
            </span>
          </div>

          <pre className="mt-4 max-h-[300px] overflow-y-auto whitespace-pre-wrap rounded-xl border-[3px] border-[#ffe14d] bg-[#0f1629] p-4 font-body text-xs leading-relaxed text-[#f8fafc] sm:text-sm">
            {draftMessage}
          </pre>

          <p className="mt-3 text-xs leading-relaxed text-[#cbd5e1]">
            Transaksi dan pembayaran tidak dilakukan di website. Setelah klik
            tombol di bawah, kamu akan langsung diarahkan ke chat WhatsApp Admin
            untuk konfirmasi stok & jadwal COD.
          </p>

          <div className="mt-5 flex flex-col gap-3">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-pop btn-pop-yellow w-full rounded-xl px-5 py-4 text-center text-xs sm:text-sm"
            >
              <Send className="h-4 w-4" strokeWidth={2.6} />
              <span>Kirim Draft & Tanya Stok ke WA</span>
            </a>

            <button
              type="button"
              onClick={handleCopyDraft}
              className="btn-pop btn-pop-white w-full rounded-xl px-5 py-3 text-xs"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#14532d]" strokeWidth={2.8} />
                  <span>Draft Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" strokeWidth={2.4} />
                  <span>Salin Teks Draft</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
