"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowDown, BadgeCheck, MessageCircle, Sparkles } from "lucide-react";
import { useLenis } from "lenis/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function ZoomHero() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const titleRef = useRef(null);
  const introMetaRef = useRef(null);
  const yellowVeilRef = useRef(null);
  const revealRef = useRef(null);
  const lenis = useLenis();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.45,
          },
        });

        tl.to(
          introMetaRef.current,
          {
            opacity: 0,
            y: -24,
            duration: 0.22,
            ease: "power1.out",
          },
          0
        )
          .to(
            titleRef.current,
            {
              scale: 24,
              duration: 0.72,
              ease: "power2.in",
            },
            0
          )
          .to(
            titleRef.current,
            {
              opacity: 0,
              duration: 0.14,
              ease: "none",
            },
            0.56
          )
          .fromTo(
            yellowVeilRef.current,
            {
              opacity: 0,
              scale: 0.92,
            },
            {
              opacity: 1,
              scale: 1,
              duration: 0.25,
              ease: "power2.out",
            },
            0.5
          )
          .fromTo(
            revealRef.current,
            {
              opacity: 0,
              y: 36,
              scale: 0.96,
              pointerEvents: "none",
            },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              pointerEvents: "auto",
              duration: 0.28,
              ease: "power2.out",
            },
            0.66
          );
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const jumpTo = (selector) => {
    const el = document.querySelector(selector);
    if (!el) return;
    if (lenis) {
      lenis.scrollTo(el, { offset: -76, duration: 1.15 });
    } else {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative h-[255vh] motion-reduce:h-auto"
    >
      <div
        ref={stageRef}
        className="sticky top-0 flex h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-4 pt-[72px] motion-reduce:relative motion-reduce:h-auto motion-reduce:py-24"
      >
        {/* Phase 1: Giant Cobalt Pop-Poster Wordmark */}
        <div
          ref={introMetaRef}
          className="pointer-events-none absolute inset-x-0 top-[96px] z-10 flex flex-col items-center gap-3 px-4 text-center sm:top-[110px]"
        >
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="font-display inline-flex items-center gap-1.5 rounded-full border-[3px] border-[#1c1710] bg-[#ffe14d] px-3 py-1 text-[11px] font-black text-[#1c1710] shadow-[3px_3px_0_#1c1710]">
              <BadgeCheck className="h-3.5 w-3.5" strokeWidth={2.6} />
              HALAL & PIRT
            </span>
            <span className="font-display inline-flex items-center rounded-full border-[3px] border-[#1c1710] bg-[#ff6b35] px-3 py-1 text-[11px] font-black text-[#1c1710] shadow-[3px_3px_0_#1c1710]">
              UMKM PURWOKERTO • SEJAK 2017
            </span>
          </div>
        </div>

        <h1
          ref={titleRef}
          className="font-display relative z-10 select-none text-center text-[clamp(2.9rem,11.2vw,10.8rem)] leading-[0.95] font-black tracking-tight text-white [text-shadow:6px_6px_0_#1c1710] sm:[text-shadow:10px_10px_0_#1c1710] will-change-transform"
        >
          CIMORING
        </h1>

        <div className="pointer-events-none absolute inset-x-0 bottom-8 z-10 flex flex-col items-center gap-3 px-4 text-center sm:bottom-10">
          <p className="max-w-md text-xs font-semibold text-[#dbe4ff] sm:text-sm">
            Pesta rasa keripik renyah khas Purwokerto — 6 varian rasa, 3 ukuran
            kemasan, pre-order segar lewat WhatsApp.
          </p>
          <div className="font-display inline-flex items-center gap-2 rounded-full border-[3px] border-[#1c1710] bg-[#fffdf5] px-4 py-1.5 text-[11px] font-black text-[#1c1710] shadow-[4px_4px_0_#1c1710]">
            <span>SCROLL UNTUK MASUK</span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" strokeWidth={2.8} />
          </div>
        </div>

        {/* Phase 2: Seamless Yellow Veil Transition */}
        <div
          ref={yellowVeilRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 bg-[#ffe14d] opacity-0 motion-reduce:hidden"
        />

        {/* Phase 2: Revealed Editorial Punchline */}
        <div
          ref={revealRef}
          className="pointer-events-none absolute inset-0 z-30 mx-auto flex max-w-4xl flex-col items-center justify-center px-4 pt-[72px] text-center text-[#1c1710] opacity-0 motion-reduce:pointer-events-auto motion-reduce:relative motion-reduce:inset-auto motion-reduce:mt-10 motion-reduce:rounded-2xl motion-reduce:border-4 motion-reduce:border-[#1c1710] motion-reduce:bg-[#ffe14d] motion-reduce:p-8 motion-reduce:opacity-100"
        >
          <span className="font-display mb-4 inline-flex items-center gap-1.5 rounded-full border-[3px] border-[#1c1710] bg-[#fffdf5] px-4 py-1.5 text-xs font-black text-[#1c1710] shadow-[4px_4px_0_#1c1710]">
            <Sparkles className="h-3.5 w-3.5 text-[#ff6b35]" strokeWidth={2.6} />
            KERIPIK CIMORING ASLI PURWOKERTO
          </span>

          <h2 className="font-display text-[clamp(2rem,5.8vw,4.6rem)] leading-[1.04] font-black tracking-tight text-[#1c1710]">
            Gigit sekali,
            <br />
            susah berhenti.
          </h2>

          <p className="mt-4 max-w-xl text-sm font-semibold text-[#3f372d] sm:text-base">
            Tipis, garing, bumbu merata tanpa pengawet. Diproduksi usaha
            keluarga UMKM Cimoring sejak 2017—tinggal pilih rasa, tanya stok di
            WA, dan bayar COD saat barang sampai.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => jumpTo("#varian")}
              className="btn-pop btn-pop-ink rounded-xl px-6 py-3.5 text-xs sm:text-sm"
            >
              <span>Jelajahi 6 Rasa</span>
              <ArrowDown className="h-4 w-4" strokeWidth={2.6} />
            </button>
            <button
              type="button"
              onClick={() => jumpTo("#kontak")}
              className="btn-pop btn-pop-orange rounded-xl px-6 py-3.5 text-xs sm:text-sm"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={2.6} />
              <span>Tanya Stok via WA</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
