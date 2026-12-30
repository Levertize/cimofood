"use client";

import { ArrowUp, MessageCircle } from "lucide-react";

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
import { useLenis } from "lenis/react";
import { BRAND } from "@/data/cimoring";
import { buildWhatsAppDraft, buildWhatsAppUrl } from "@/lib/whatsapp";

export default function ShowcaseFooter() {
  const lenis = useLenis();

  const quickWaUrl = buildWhatsAppUrl(
    buildWhatsAppDraft({
      selectedFlavorIds: ["original"],
      sizeId: "200g",
      quantity: 1,
    })
  );

  const scrollTop = () => {
    if (lenis) {
      lenis.scrollTo(0, { duration: 1.2 });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer className="border-t-[5px] border-[#1c1710] bg-[#ffe14d] text-[#1c1710]">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-center lg:px-8">
        <div>
          <div className="font-display inline-flex items-center border-[3px] border-[#1c1710] bg-[#1c1710] px-3 py-1 text-base font-black text-[#ffe14d]">
            {BRAND.name.toUpperCase()}
          </div>
          <p className="mt-3 max-w-md text-sm font-bold text-[#1c1710]">
            Reseller Resmi {BRAND.producer} {BRAND.city} sejak {BRAND.since}.
          </p>
          <p className="mt-1 text-xs font-semibold text-[#1c1710]/80">
            Bersertifikat Halal & Izin PIRT Dinkes • Pemesanan Pre-Order & COD
            langsung via WhatsApp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={BRAND.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-pop btn-pop-white rounded-xl px-4 py-2.5 text-xs"
          >
            <InstagramIcon className="h-4 w-4" />
            <span>{BRAND.instagramHandle}</span>
          </a>

          <a
            href={quickWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-pop btn-pop-orange rounded-xl px-4 py-2.5 text-xs"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={2.5} />
            <span>WhatsApp Admin</span>
          </a>

          <button
            type="button"
            onClick={scrollTop}
            aria-label="Kembali ke paling atas"
            className="btn-pop btn-pop-ink h-11 w-11 rounded-xl p-0"
          >
            <ArrowUp className="h-4 w-4" strokeWidth={2.8} />
          </button>
        </div>
      </div>
    </footer>
  );
}
