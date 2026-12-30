"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const TAPE_TOP =
  "RENYAH • GURIH • HALAL • PIRT DINKES • RENYAH • GURIH • HALAL • PIRT DINKES • RENYAH • GURIH • HALAL • PIRT DINKES • ";
const TAPE_BOTTOM =
  "SEJAK 2017 • USAHA KELUARGA PURWOKERTO • PRE-ORDER FRESH • BAYAR COD • SEJAK 2017 • USAHA KELUARGA PURWOKERTO • ";

export default function KineticTapes() {
  const wrapRef = useRef(null);
  const topRowRef = useRef(null);
  const bottomRowRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          topRowRef.current,
          { xPercent: 0 },
          {
            xPercent: -24,
            ease: "none",
            scrollTrigger: {
              trigger: wrapRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.4,
            },
          }
        );

        gsap.fromTo(
          bottomRowRef.current,
          { xPercent: -24 },
          {
            xPercent: 0,
            ease: "none",
            scrollTrigger: {
              trigger: wrapRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.4,
            },
          }
        );
      });

      return () => mm.revert();
    },
    { scope: wrapRef }
  );

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="relative z-20 -mt-5 overflow-x-clip py-6 sm:py-8"
    >
      <div className="tape-band -mx-6 -rotate-[2.4deg] bg-[#ffe14d] py-3 text-[#1c1710] shadow-[0_6px_0_#1c1710]">
        <div
          ref={topRowRef}
          className="font-display inline-block text-lg font-black tracking-tight sm:text-2xl lg:text-3xl will-change-transform"
        >
          {TAPE_TOP}
          {TAPE_TOP}
        </div>
      </div>

      <div className="tape-band -mx-6 mt-2 rotate-[1.8deg] bg-[#ff6b35] py-3 text-[#1c1710] shadow-[0_6px_0_#1c1710]">
        <div
          ref={bottomRowRef}
          className="font-display inline-block text-lg font-black tracking-tight sm:text-2xl lg:text-3xl will-change-transform"
        >
          {TAPE_BOTTOM}
          {TAPE_BOTTOM}
        </div>
      </div>
    </div>
  );
}
