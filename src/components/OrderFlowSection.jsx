"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Scissors } from "lucide-react";
import { ORDER_STEPS } from "@/data/cimoring";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const STUB_LABELS = [
  "PILIH RASA",
  "DRAFT WA",
  "FRESH UMKM",
  "BAYAR COD",
];

function ArticulatedScissors({ topBladeRef, bottomBladeRef }) {
  return (
    <svg
      viewBox="0 0 116 84"
      fill="none"
      aria-hidden="true"
      className="h-14 w-20 drop-shadow-[4px_5px_0_#1c1710] sm:h-16 sm:w-24"
    >
      {/* Bottom Blade + Orange Handle (pivots around screw at 50, 42) */}
      <g ref={bottomBladeRef} style={{ transformOrigin: "50px 42px" }}>
        {/* Metal lower blade */}
        <path
          d="M46 42 L106 23 C110 22 112 26 108 30 L56 49 Z"
          fill="#fffdf5"
          stroke="#1c1710"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Lower handle shank */}
        <path
          d="M48 44 L29 56"
          stroke="#1c1710"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* Lower finger ring */}
        <circle
          cx="22"
          cy="60"
          r="13"
          fill="#ff6b35"
          stroke="#1c1710"
          strokeWidth="4.5"
        />
        <circle cx="22" cy="60" r="5.5" fill="#1d3fd6" stroke="#1c1710" strokeWidth="3" />
      </g>

      {/* Top Blade + Yellow Handle (pivots around screw at 50, 42) */}
      <g ref={topBladeRef} style={{ transformOrigin: "50px 42px" }}>
        {/* Metal upper blade */}
        <path
          d="M46 42 L106 61 C110 62 112 58 108 54 L56 35 Z"
          fill="#e2e8f0"
          stroke="#1c1710"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Upper handle shank */}
        <path
          d="M48 40 L29 28"
          stroke="#1c1710"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* Upper finger ring */}
        <circle
          cx="22"
          cy="24"
          r="13"
          fill="#ffe14d"
          stroke="#1c1710"
          strokeWidth="4.5"
        />
        <circle cx="22" cy="24" r="5.5" fill="#1d3fd6" stroke="#1c1710" strokeWidth="3" />
      </g>

      {/* Pivot Rivet Screw */}
      <circle
        cx="50"
        cy="42"
        r="6.5"
        fill="#ffe14d"
        stroke="#1c1710"
        strokeWidth="3.5"
      />
      <circle cx="50" cy="42" r="2" fill="#1c1710" />
    </svg>
  );
}

export default function OrderFlowSection() {
  const sectionRef = useRef(null);
  const pinStageRef = useRef(null);
  const gridRef = useRef(null);
  const scissorsWrapRef = useRef(null);
  const topBladeRef = useRef(null);
  const bottomBladeRef = useRef(null);
  const cutProgressLineRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Desktop (>= 1024px): Full 4-card horizontal scissor snip + detached stubs falling into #kontak
      mm.add(
        "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        () => {
          const grid = gridRef.current;
          const scissorsWrap = scissorsWrapRef.current;
          const topBlade = topBladeRef.current;
          const bottomBlade = bottomBladeRef.current;
          const cutLine = cutProgressLineRef.current;
          if (!grid || !scissorsWrap || !topBlade || !bottomBlade) return;

          const stubsInner = gsap.utils.toArray(".stub-cut-inner", grid);
          const stubsFall = gsap.utils.toArray(".stub-fall-wrap", grid);
          const sparks = gsap.utils.toArray(".cut-spark", grid);

          gsap.set(scissorsWrap, {
            x: -64,
            opacity: 0,
            scale: 0.9,
          });
          gsap.set(cutLine, { scaleX: 0, transformOrigin: "left center" });
          gsap.set(sparks, { opacity: 0, scale: 0 });

          // Stage 1: Pin section while scissors glide across all 4 cards and snip each stub loose
          const cutTl = gsap.timeline({
            scrollTrigger: {
              trigger: pinStageRef.current,
              start: "top top",
              end: "+=1150",
              pin: true,
              scrub: 0.45,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const p = self.progress;
                // Articulated snip-snip blade motion synced smoothly to scroll progress
                const snipWave =
                  p > 0.04 && p < 0.92
                    ? Math.abs(Math.sin(p * Math.PI * 16))
                    : 0;
                const angle = 4 + snipWave * 19;
                gsap.set(topBlade, { rotation: -angle });
                gsap.set(bottomBlade, { rotation: angle });
              },
            },
          });

          // Scissors enter on the left edge of the perforated line
          cutTl.to(
            scissorsWrap,
            {
              opacity: 1,
              scale: 1,
              x: -16,
              duration: 0.08,
              ease: "power2.out",
            },
            0
          );

          // Scissors slice steadily from left edge to past the right edge of all 4 cards
          cutTl.to(
            scissorsWrap,
            {
              x: () => grid.offsetWidth + 32,
              duration: 0.84,
              ease: "none",
            },
            0.06
          );

          // Glowing cut trail along the dashed seam behind the blades
          cutTl.to(
            cutLine,
            {
              scaleX: 1,
              duration: 0.84,
              ease: "none",
            },
            0.06
          );

          // As scissors finish slicing each card (0..3), spark pops & that card's stub detaches cleanly
          const detachTimes = [0.24, 0.45, 0.66, 0.85];
          const detachTilts = [-6, 5, -5.5, 6.5];

          stubsInner.forEach((stub, idx) => {
            const t = detachTimes[idx];
            if (sparks[idx]) {
              cutTl
                .fromTo(
                  sparks[idx],
                  { opacity: 0, scale: 0.3, y: 0 },
                  {
                    opacity: 1,
                    scale: 1.15,
                    y: -14,
                    duration: 0.05,
                    ease: "power2.out",
                  },
                  t - 0.03
                )
                .to(
                  sparks[idx],
                  {
                    opacity: 0,
                    scale: 0.4,
                    y: -28,
                    duration: 0.07,
                    ease: "power2.in",
                  },
                  t + 0.02
                );
            }

            cutTl.to(
              stub,
              {
                y: 34 + (idx % 2) * 10,
                rotation: detachTilts[idx],
                duration: 0.14,
                ease: "back.out(1.6)",
              },
              t
            );
          });

          // Scissors exit cleanly to the right at the end of the cut
          cutTl.to(
            scissorsWrap,
            {
              opacity: 0,
              scale: 0.85,
              duration: 0.08,
              ease: "power2.in",
            },
            0.9
          );

          // Stage 2: After pin releases, all 4 cut paper slips drop directly onto
          // #kontak-badge (inner stubs) and #kontak-heading "Susun Draft, Cek Stok di WA." (outer stubs),
          // physically bonking them with strong elastic squash & bounce, then ricocheting off!
          const kontakSection = document.getElementById("kontak");
          const kontakBadge = document.getElementById("kontak-badge");
          const kontakHeading = document.getElementById("kontak-heading");
          const kontakSparks = document.getElementById("kontak-sparks");
          const kontakSub = document.getElementById("kontak-sub");
          const kontakWords = gsap.utils.toArray("#kontak-heading .kontak-word");

          const stage1StubOffsets = [34, 44, 34, 44];

          // Exact pin-spacer-free vertical distance from grid.bottom to #kontak-badge top
          const getBaseGapToBadge = () => {
            if (!pinStageRef.current || !grid || !sectionRef.current || !kontakSection) {
              return 320;
            }
            const gapInsideStage = Math.max(
              0,
              pinStageRef.current.getBoundingClientRect().bottom -
                grid.getBoundingClientRect().bottom
            );
            const sectionPb =
              parseFloat(window.getComputedStyle(sectionRef.current).paddingBottom) || 0;
            const kontakPt =
              parseFloat(window.getComputedStyle(kontakSection).paddingTop) || 0;
            return gapInsideStage + sectionPb + kontakPt;
          };

          const getHeadingExtraOffset = () => {
            if (!kontakBadge || !kontakHeading) return 68;
            return Math.max(
              48,
              kontakHeading.getBoundingClientRect().top -
                kontakBadge.getBoundingClientRect().top +
                18
            );
          };

          // Inner stubs (1, 2) target the yellow KONTAK badge; outer stubs (0, 3) drop deeper onto "Susun Draft, Cek Stok di WA."
          const hitX = [135, 115, -115, -135];
          const hitRotations = [10, -8, 9, -10];
          const ricochetX = [-120, -65, 65, 120];
          const ricochetY = [-92, -110, -105, -88];
          const ricochetRot = [-38, 32, -34, 40];

          const getStubImpactY = (idx) => {
            const baseGap = getBaseGapToBadge();
            const isOuter = idx === 0 || idx === 3;
            const targetDepth = isOuter ? getHeadingExtraOffset() + 20 : 28;
            return baseGap - stage1StubOffsets[idx] + targetDepth;
          };

          const fallTl = gsap.timeline({
            scrollTrigger: {
              trigger: kontakSection || sectionRef.current,
              start: "top 98%",
              end: "top 14%",
              scrub: 0.4,
              invalidateOnRefresh: true,
            },
          });

          // 2A. Gravity drop directly onto KONTAK badge (stubs 1,2 at t=0.40) & Susun Draft heading (stubs 0,3 at t=0.46)
          stubsFall.forEach((wrap, idx) => {
            const isOuter = idx === 0 || idx === 3;
            const impactTime = isOuter ? 0.46 : 0.4;

            fallTl.to(
              wrap,
              {
                y: () => getStubImpactY(idx),
                x: hitX[idx],
                rotation: hitRotations[idx],
                scale: 0.94,
                ease: "power2.in",
                duration: impactTime,
              },
              0
            );

            // 2B. Sharp physical ricochet off the badge / heading words!
            fallTl.to(
              wrap,
              {
                y: () => getStubImpactY(idx) + ricochetY[idx],
                x: hitX[idx] + ricochetX[idx],
                rotation: ricochetRot[idx],
                scale: 0.86,
                ease: "power2.out",
                duration: 0.2,
              },
              impactTime
            );

            // 2C. Tumble away to the sides & vanish cleanly so form stays clear
            fallTl.to(
              wrap,
              {
                y: () => getStubImpactY(idx) + 110,
                x: hitX[idx] + ricochetX[idx] * 2.2,
                rotation: ricochetRot[idx] * 1.9,
                opacity: 0,
                scale: 0.6,
                ease: "power2.in",
                duration: 0.24,
              },
              impactTime + 0.2
            );
          });

          // 2D. KONTAK & TANYA STOK WHATSAPP badge gets bonked hard & springs back!
          if (kontakBadge) {
            fallTl
              .to(
                kontakBadge,
                {
                  y: 24,
                  scaleX: 1.15,
                  scaleY: 0.74,
                  rotation: -5,
                  duration: 0.07,
                  ease: "power3.out",
                },
                0.4
              )
              .to(
                kontakBadge,
                {
                  y: -11,
                  scaleX: 0.93,
                  scaleY: 1.12,
                  rotation: 3.8,
                  duration: 0.1,
                  ease: "power2.out",
                },
                0.47
              )
              .to(
                kontakBadge,
                {
                  y: 5,
                  scaleX: 1.04,
                  scaleY: 0.96,
                  rotation: -1.8,
                  duration: 0.09,
                  ease: "power1.inOut",
                },
                0.57
              )
              .to(
                kontakBadge,
                {
                  y: 0,
                  scaleX: 1,
                  scaleY: 1,
                  rotation: 0,
                  duration: 0.11,
                  ease: "power2.out",
                },
                0.66
              );
          }

          // 2E. Comic impact burst right above the badge on collision
          if (kontakSparks) {
            fallTl
              .fromTo(
                kontakSparks,
                { opacity: 0, scale: 0.3, y: 14 },
                {
                  opacity: 1,
                  scale: 1.25,
                  y: -10,
                  duration: 0.08,
                  ease: "power2.out",
                },
                0.4
              )
              .to(
                kontakSparks,
                {
                  opacity: 0,
                  scale: 1.6,
                  y: -28,
                  duration: 0.16,
                  ease: "power2.in",
                },
                0.48
              );
          }

          // 2F. Every word of "Susun Draft, Cek Stok di WA." gets physically knocked down & rebounds!
          if (kontakWords.length > 0) {
            const wordOffsets = [
              { y: 26, x: -12, rot: -9.5, hitAt: 0.45 },
              { y: 30, x: -6, rot: -6.5, hitAt: 0.46 },
              { y: 24, x: -2, rot: 5.5, hitAt: 0.43 },
              { y: 24, x: 2, rot: -5.5, hitAt: 0.43 },
              { y: 30, x: 7, rot: 6.8, hitAt: 0.46 },
              { y: 26, x: 13, rot: 9.5, hitAt: 0.45 },
            ];

            kontakWords.forEach((word, i) => {
              const cfg = wordOffsets[i % wordOffsets.length];

              fallTl
                .to(
                  word,
                  {
                    y: cfg.y,
                    x: cfg.x,
                    rotation: cfg.rot,
                    scaleY: 0.8,
                    scaleX: 1.08,
                    duration: 0.08,
                    ease: "power3.out",
                  },
                  cfg.hitAt
                )
                .to(
                  word,
                  {
                    y: -10,
                    x: -cfg.x * 0.4,
                    rotation: -cfg.rot * 0.5,
                    scaleY: 1.1,
                    scaleX: 0.96,
                    duration: 0.1,
                    ease: "power2.out",
                  },
                  cfg.hitAt + 0.08
                )
                .to(
                  word,
                  {
                    y: 4,
                    x: cfg.x * 0.2,
                    rotation: cfg.rot * 0.22,
                    scaleY: 0.97,
                    scaleX: 1.02,
                    duration: 0.09,
                    ease: "power1.inOut",
                  },
                  cfg.hitAt + 0.18
                )
                .to(
                  word,
                  {
                    y: 0,
                    x: 0,
                    rotation: 0,
                    scaleY: 1,
                    scaleX: 1,
                    duration: 0.11,
                    ease: "power2.out",
                  },
                  cfg.hitAt + 0.27
                );
            });
          }

          // 2G. Subtitle reacts with a soft sympathetic jolt
          if (kontakSub) {
            fallTl
              .to(
                kontakSub,
                { y: 12, duration: 0.09, ease: "power2.out" },
                0.47
              )
              .to(
                kontakSub,
                { y: -3, duration: 0.1, ease: "power2.out" },
                0.56
              )
              .to(
                kontakSub,
                { y: 0, duration: 0.1, ease: "power2.out" },
                0.66
              );
          }
        }
      );

      // Tablet & Mobile (< 1024px): Per-card scissor snip & stub peel-drop without locking viewport
      mm.add(
        "(max-width: 1023px) and (prefers-reduced-motion: no-preference)",
        () => {
          const cards = gsap.utils.toArray(".order-step-card", sectionRef.current);
          cards.forEach((card, idx) => {
            const stub = card.querySelector(".stub-cut-inner");
            const miniScissors = card.querySelector(".mobile-mini-scissors");

            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: card,
                start: "top 78%",
                end: "bottom 35%",
                scrub: 0.45,
              },
            });

            if (miniScissors) {
              tl.fromTo(
                miniScissors,
                { xPercent: -20, opacity: 0 },
                { xPercent: 18, opacity: 1, duration: 0.15 }
              )
                .to(miniScissors, {
                  xPercent: 420,
                  duration: 0.6,
                  ease: "none",
                })
                .to(miniScissors, { opacity: 0, duration: 0.15 });
            }

            if (stub) {
              tl.to(
                stub,
                {
                  y: 22,
                  rotation: idx % 2 === 0 ? -3.5 : 3.5,
                  duration: 0.35,
                  ease: "power2.out",
                },
                0.52
              );
            }
          });
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="cara-pesan"
      ref={sectionRef}
      className="relative z-20 mx-auto max-w-7xl scroll-mt-24 px-4 pt-16 pb-10 sm:px-6 lg:px-8 lg:pt-8 lg:pb-16"
    >
      <div
        ref={pinStageRef}
        className="flex flex-col justify-center lg:min-h-[100svh] lg:pt-[72px]"
      >
        {/* Heading Row */}
        <div className="mb-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end lg:mb-12">
          <div>
            <span className="font-display inline-flex items-center gap-2 rounded-full border-[3px] border-[#1c1710] bg-[#ffe14d] px-4 py-1.5 text-xs font-black text-[#1c1710] shadow-[4px_4px_0_#1c1710]">
              <Scissors className="h-3.5 w-3.5" strokeWidth={2.7} />
              <span>ALUR PRE-ORDER & COD</span>
            </span>
            <h2 className="font-display mt-4 text-3xl leading-[1.06] font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
              Tanpa ribet akun,
              <br />
              langsung lewat WhatsApp.
            </h2>
          </div>

          <div className="max-w-md">
            <p className="text-sm font-medium text-[#dbe4ff] sm:text-base">
              Website ini murni etalase interaktif untuk memilih rasa &
              menyiapkan draft pesan. Konfirmasi stok dan pembayaran COD tetap
              langsung bersama admin di WhatsApp.
            </p>
            <p className="font-display mt-2 hidden text-[11px] font-bold tracking-wide text-[#ffe14d] lg:block">
              Scroll pelan untuk melihat potongan kupon meluncur ke form WA ↓
            </p>
          </div>
        </div>

        {/* 4 Ticket Cards + Desktop Floating Articulated SVG Scissors Track */}
        <div ref={gridRef} className="relative overflow-visible">
          {/* Desktop Cut Seam Highlight + Articulated SVG Scissors aligned to the dashed line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[62px] z-40 hidden lg:block"
          >
            {/* Glowing cut progress line right along the perforation */}
            <div
              ref={cutProgressLineRef}
              className="h-[4px] w-full rounded-full bg-[#ffe14d] shadow-[0_0_12px_rgba(255,225,77,0.85)]"
            />

            {/* Articulated SVG Scissors gliding across */}
            <div
              ref={scissorsWrapRef}
              className="absolute top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 will-change-transform"
            >
              <ArticulatedScissors
                topBladeRef={topBladeRef}
                bottomBladeRef={bottomBladeRef}
              />
            </div>
          </div>

          {/* 4 Perforated Ticket Cards */}
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {ORDER_STEPS.map((item, idx) => (
              <div
                key={item.step}
                className="order-step-card relative flex flex-col overflow-visible"
              >
                {/* TOP TICKET BODY (stays anchored while bottom stub gets snipped off) */}
                <div
                  className="relative z-10 flex flex-1 flex-col justify-between rounded-t-2xl border-4 border-b-0 border-[#1c1710] p-6 pb-5 text-[#1c1710] shadow-[8px_4px_0_var(--shadow-color)]"
                  style={{ backgroundColor: item.accent }}
                >
                  <div>
                    <div className="font-display tabular-nums inline-flex h-11 w-11 items-center justify-center rounded-xl border-[3px] border-[#1c1710] bg-[#1c1710] text-sm font-black text-[#ffe14d]">
                      {item.step}
                    </div>

                    <h3 className="font-display mt-5 text-lg leading-snug font-black">
                      {item.title}
                    </h3>

                    <p className="font-display mt-2.5 text-[11.5px] font-normal leading-[1.65] text-[#1c1710]/90">
                      {item.desc}
                    </p>
                  </div>

                  {/* Subtle ticket notch dots on left & right edge right at the cut seam */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-2.5 -left-[10px] z-20 h-4 w-4 rounded-full border-[3px] border-[#1c1710] bg-[var(--bg-canvas)]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-[10px] -bottom-2.5 z-20 h-4 w-4 rounded-full border-[3px] border-[#1c1710] bg-[var(--bg-canvas)]"
                  />

                  {/* Paper snip spark popping on cut */}
                  <div
                    aria-hidden="true"
                    className="cut-spark pointer-events-none absolute right-5 -bottom-3 z-30 hidden gap-1 lg:flex"
                  >
                    <span className="h-2.5 w-2.5 rotate-12 border-2 border-[#1c1710] bg-[#ffe14d]" />
                    <span className="h-2 w-2 -rotate-45 border-2 border-[#1c1710] bg-[#fffdf5]" />
                    <span className="h-2.5 w-2.5 rotate-45 border-2 border-[#1c1710] bg-[#ff6b35]" />
                  </div>

                  {/* Mobile-only mini scissor icon sliding along each card's cut line */}
                  <span
                    aria-hidden="true"
                    className="mobile-mini-scissors pointer-events-none absolute -bottom-3.5 left-2 z-30 inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1c1710] bg-[#ffe14d] text-[#1c1710] shadow-[2px_2px_0_#1c1710] lg:hidden"
                  >
                    <Scissors className="h-4 w-4" strokeWidth={2.6} />
                  </span>
                </div>

                {/* DETACHABLE BOTTOM COUPON STUB (Snipped loose in Stage 1, falls & bonks #kontak in Stage 2) */}
                <div className="stub-fall-wrap pointer-events-none relative z-30 will-change-transform">
                  <div
                    className="stub-cut-inner relative flex h-[64px] items-center justify-between rounded-b-2xl border-4 border-t-[3px] border-[#1c1710] border-t-[#1c1710] px-6 text-[#1c1710] shadow-[8px_8px_0_var(--shadow-color)] will-change-transform"
                    style={{
                      backgroundColor: item.accent,
                      borderTopStyle: "dashed",
                    }}
                  >
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1c1710]/80">
                      Tahap {idx + 1} dari 4
                    </span>
                    <span className="font-display rounded-md border-2 border-[#1c1710] bg-[#fffdf5] px-2 py-0.5 text-[10px] font-black text-[#1c1710]">
                      {STUB_LABELS[idx]}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
