"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useLenis } from "lenis/react";
import {
  ArrowRight,
  Flame,
  MessageCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { FLAVORS, PACK_SIZES } from "@/data/cimoring";

gsap.registerPlugin(ScrollTrigger, useGSAP);

function SpiceDots({ level, darkText = true }) {
  return (
    <div
      className="inline-flex items-center gap-1"
      aria-label={`Level pedas ${level} dari 5`}
    >
      {[1, 2, 3, 4, 5].map((dot) => {
        const active = dot <= level;
        return (
          <Flame
            key={dot}
            className="h-3.5 w-3.5"
            strokeWidth={2.4}
            fill={active ? (darkText ? "#b50f2a" : "#ffe14d") : "none"}
            color={
              active
                ? darkText
                  ? "#1c1710"
                  : "#ffe14d"
                : darkText
                  ? "rgba(28, 23, 16, 0.3)"
                  : "rgba(255, 255, 255, 0.35)"
            }
          />
        );
      })}
    </div>
  );
}

export default function FlavorShowcase({ onSelectForWhatsApp }) {
  const sectionRef = useRef(null);
  const pinWrapRef = useRef(null);
  const trackRef = useRef(null);
  const overlayRef = useRef(null);
  const lastTriggerRef = useRef(null);

  const [activeFlavor, setActiveFlavor] = useState(null);
  const [origin, setOrigin] = useState({ x: "50%", y: "50%" });
  const [progressIndex, setProgressIndex] = useState(0);
  const lenis = useLenis();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
        () => {
          const track = trackRef.current;
          const pinWrap = pinWrapRef.current;
          if (!track || !pinWrap) return;

          const getDistance = () =>
            Math.max(0, track.scrollWidth - window.innerWidth + 64);

          gsap.to(track, {
            x: () => -getDistance(),
            ease: "none",
            scrollTrigger: {
              trigger: pinWrap,
              pin: true,
              scrub: 0.65,
              start: "top top",
              end: () => `+=${Math.max(1200, getDistance() * 1.15)}`,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const idx = Math.min(
                  FLAVORS.length - 1,
                  Math.floor(self.progress * FLAVORS.length)
                );
                setProgressIndex(idx);
              },
            },
          });
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const openDetail = (flavor, clientX, clientY, triggerEl) => {
    lastTriggerRef.current = triggerEl;
    setOrigin({ x: `${clientX}px`, y: `${clientY}px` });
    setActiveFlavor(flavor);
  };

  const closeDetail = () => {
    setActiveFlavor(null);
    lastTriggerRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!activeFlavor) return;

    lenis?.stop();
    document.documentElement.classList.add("modal-open");

    const timer = setTimeout(() => {
      overlayRef.current?.focus();
    }, 80);

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setActiveFlavor(null);
        lastTriggerRef.current?.focus({ preventScroll: true });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      document.documentElement.classList.remove("modal-open");
      lenis?.start();
    };
  }, [activeFlavor, lenis]);

  const handleCardClick = (e, flavor) => {
    openDetail(flavor, e.clientX, e.clientY, e.currentTarget);
  };

  const handleCardKeyDown = (e, flavor) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      openDetail(
        flavor,
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
        e.currentTarget
      );
    }
  };

  const handlePickToWhatsApp = () => {
    if (!activeFlavor) return;
    const picked = activeFlavor;
    closeDetail();
    setTimeout(() => {
      onSelectForWhatsApp(picked);
    }, 180);
  };

  return (
    <section id="varian" ref={sectionRef} className="relative">
      <div
        ref={pinWrapRef}
        className="relative flex flex-col justify-center py-16 md:h-[100svh] md:overflow-hidden md:py-0 md:pt-[72px]"
      >
        {/* Top Section Header */}
        <div className="mx-auto mb-6 flex w-full max-w-7xl flex-wrap items-end justify-between gap-4 px-4 sm:px-6 md:mb-8 lg:px-8">
          <div>
            <span className="font-display inline-flex items-center rounded-full border-[3px] border-[#1c1710] bg-[#ffe14d] px-3.5 py-1 text-[11px] font-black text-[#1c1710] shadow-[3px_3px_0_#1c1710]">
              6 VARIAN RASA • 3 UKURAN
            </span>
            <h2 className="font-display mt-3 text-3xl leading-[1.05] font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
              Pesta Rasa Cimoring.
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-lg border-[3px] border-[#1c1710] bg-[#fffdf5] px-3.5 py-2 text-xs font-bold text-[#1c1710] shadow-[4px_4px_0_#1c1710] md:inline-flex">
              Klik kartu untuk detail & tanya stok
            </span>
            <span className="font-display tabular-nums hidden rounded-lg border-[3px] border-[#1c1710] bg-[#ff6b35] px-3.5 py-2 text-xs font-black text-[#1c1710] shadow-[4px_4px_0_#1c1710] md:inline-flex">
              {String(progressIndex + 1).padStart(2, "0")} / 06
            </span>
            <span className="rounded-lg border-[3px] border-[#1c1710] bg-[#fffdf5] px-3 py-1.5 text-xs font-bold text-[#1c1710] shadow-[3px_3px_0_#1c1710] md:hidden">
              Geser & klik kartu →
            </span>
          </div>
        </div>

        {/* Horizontal Gallery Track (Desktop GSAP Pinned / Mobile Smooth Swipe Rail) */}
        <div
          ref={trackRef}
          className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-6 md:w-max md:snap-none md:gap-8 md:overflow-visible md:px-12 md:pb-4 will-change-transform"
        >
          {FLAVORS.map((flavor) => (
            <article
              key={flavor.id}
              tabIndex={0}
              role="button"
              aria-label={`Lihat detail rasa ${flavor.name}`}
              onClick={(e) => handleCardClick(e, flavor)}
              onKeyDown={(e) => handleCardKeyDown(e, flavor)}
              className="brutal-card-lg group relative flex w-[80vw] max-w-[355px] flex-none snap-center cursor-pointer flex-col justify-between rounded-2xl p-4 text-left transition-transform duration-300 hover:-rotate-2 focus-visible:-rotate-1 sm:w-[340px] md:w-[360px] md:p-5"
              style={{
                backgroundColor: flavor.cardBg,
                color: flavor.cardText,
              }}
            >
              {/* Card Top Meta */}
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="font-display tabular-nums rounded-md border-[3px] border-[#1c1710] bg-[#fffdf5] px-2.5 py-0.5 text-xs font-black text-[#1c1710]">
                  {flavor.index}
                </span>
                <span className="rounded-full border-2 border-[#1c1710] bg-[#fffdf5]/90 px-2.5 py-0.5 text-[11px] font-extrabold text-[#1c1710]">
                  {flavor.tag}
                </span>
              </div>

              {/* Real Studio Product Photograph */}
              <div className="relative overflow-hidden rounded-xl border-[4px] border-[#1c1710] bg-[#f4ece0]">
                <img
                  src={flavor.image}
                  alt={`Keripik Cimoring rasa ${flavor.name}`}
                  width={800}
                  height={600}
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>

              {/* Card Body */}
              <div className="mt-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl leading-tight font-black tracking-tight sm:text-2xl">
                    {flavor.name}
                  </h3>
                  <SpiceDots level={flavor.spiceLevel} darkText />
                </div>

                <p className="font-display mt-2 line-clamp-2 text-[11px] font-normal leading-[1.55] text-[#1c1710]/85 sm:text-xs">
                  {flavor.tagline}
                </p>

                <div className="mt-4 flex items-center justify-between border-t-[3px] border-[#1c1710] pt-3">
                  <span className="font-display tabular-nums text-xs font-black">
                    Mulai 13K
                  </span>
                  <span className="font-display inline-flex items-center gap-1 text-xs font-black underline decoration-2 underline-offset-4">
                    Lihat Detail
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Click-Origin Circular Clip-Path Fullscreen Flavor Detail Overlay */}
      <div
        ref={overlayRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="flavor-detail-title"
        aria-hidden={!activeFlavor}
        tabIndex={-1}
        data-lenis-prevent
        onClick={(e) => {
          if (e.target === e.currentTarget) closeDetail();
        }}
        className={`det-overlay overflow-y-auto ${activeFlavor ? "is-open" : ""}`}
        style={{
          "--origin-x": origin.x,
          "--origin-y": origin.y,
          backgroundColor: activeFlavor?.modalBg ?? "#ffe14d",
          color: activeFlavor?.modalText ?? "#1c1710",
        }}
      >
        <div className="det-content mx-auto flex min-h-full max-w-5xl flex-col justify-center px-4 py-12 sm:px-8">
          <div className="mb-6 flex items-center justify-between">
            <span className="font-display inline-flex items-center gap-2 rounded-full border-[3px] border-[#1c1710] bg-[#fffdf5] px-4 py-1.5 text-xs font-black text-[#1c1710] shadow-[4px_4px_0_#1c1710]">
              <ShieldCheck className="h-4 w-4 text-[#14532d]" strokeWidth={2.5} />
              HALAL & BERIZIN PIRT DINKES
            </span>

            <button
              type="button"
              onClick={closeDetail}
              aria-label="Tutup detail rasa"
              className="btn-pop btn-pop-white h-12 w-12 rounded-full p-0"
            >
              <X className="h-5 w-5" strokeWidth={2.8} />
            </button>
          </div>

          {activeFlavor && (
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="brutal-card-lg overflow-hidden rounded-2xl bg-[#fffdf5] p-3">
                  <img
                    src={activeFlavor.image}
                    alt={`Foto studio Keripik Cimoring rasa ${activeFlavor.name}`}
                    width={900}
                    height={675}
                    className="aspect-[4/3] w-full rounded-xl border-[4px] border-[#1c1710] object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-display rounded-md border-[3px] border-[#1c1710] bg-[#fffdf5] px-3 py-1 text-xs font-black text-[#1c1710]">
                    VARIAN {activeFlavor.index}
                  </span>
                  <span className="rounded-full border-[3px] border-[#1c1710] bg-[#1c1710] px-3 py-1 text-xs font-bold text-[#ffe14d]">
                    {activeFlavor.tag}
                  </span>
                  <SpiceDots
                    level={activeFlavor.spiceLevel}
                    darkText={activeFlavor.modalText === "#1c1710"}
                  />
                </div>

                <h3
                  id="flavor-detail-title"
                  className="font-display mt-4 text-4xl leading-[1.03] font-black tracking-tight sm:text-5xl"
                >
                  {activeFlavor.name}
                </h3>

                <p className="font-display mt-4 text-[13px] font-normal leading-[1.7] opacity-95 sm:text-sm">
                  {activeFlavor.description}
                </p>

                {/* Uniform 3 Pack Sizes */}
                <div className="mt-6 grid grid-cols-3 gap-2.5 sm:gap-3">
                  {PACK_SIZES.map((pack) => (
                    <div
                      key={pack.id}
                      className="rounded-xl border-[3px] border-[#1c1710] bg-[#fffdf5] p-3 text-center text-[#1c1710] shadow-[4px_4px_0_#1c1710]"
                    >
                      <div className="font-display text-xs font-black sm:text-sm">
                        {pack.weight}
                      </div>
                      <div className="font-display tabular-nums mt-1 text-lg font-black text-[#1d3fd6] sm:text-xl">
                        {pack.shortPrice}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={handlePickToWhatsApp}
                    className="btn-pop btn-pop-ink rounded-xl px-6 py-4 text-xs sm:text-sm"
                  >
                    <MessageCircle className="h-4 w-4" strokeWidth={2.5} />
                    <span>Buat Draft WA Rasa {activeFlavor.name}</span>
                  </button>

                  <button
                    type="button"
                    onClick={closeDetail}
                    className="btn-pop btn-pop-white rounded-xl px-5 py-4 text-xs sm:text-sm"
                  >
                    Kembali
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
