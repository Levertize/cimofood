"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { STORY_FACTS } from "@/data/cimoring";

gsap.registerPlugin(ScrollTrigger, useGSAP);

function PushpinSvg() {
  return (
    <svg
      viewBox="0 0 64 74"
      fill="none"
      aria-hidden="true"
      className="h-14 w-12 drop-shadow-[3px_6px_0_rgba(28,23,16,0.45)] sm:h-16 sm:w-14"
    >
      <ellipse cx="35" cy="64" rx="11" ry="4.5" fill="rgba(28,23,16,0.28)" />
      <path
        d="M32 45 L32 63"
        stroke="#1c1710"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <ellipse
        cx="32"
        cy="42"
        rx="16"
        ry="7"
        fill="#ff6b35"
        stroke="#1c1710"
        strokeWidth="3.5"
      />
      <path
        d="M23 22 L20 40 C20 44 44 44 44 40 L41 22 Z"
        fill="#e8321c"
        stroke="#1c1710"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <ellipse
        cx="32"
        cy="19"
        rx="19"
        ry="10"
        fill="#ff6b35"
        stroke="#1c1710"
        strokeWidth="3.5"
      />
      <path
        d="M20 17 C24 12 34 11 41 14"
        stroke="#ffe14d"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PaperclipSvg({ className = "h-14 w-10" }) {
  return (
    <svg
      viewBox="0 0 48 92"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M15 26 V67 C15 76 23 82 31 82 C39 82 43 76 43 67 V21 C43 10 35 4 24 4 C13 4 6 11 6 22 V63 C6 69 10 73 16 73 C22 73 26 69 26 62 V28"
        stroke="#1c1710"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15 26 V67 C15 76 23 82 31 82 C39 82 43 76 43 67 V21 C43 10 35 4 24 4 C13 4 6 11 6 22 V63 C6 69 10 73 16 73 C22 73 26 69 26 62 V28"
        stroke="#fffdf5"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TypeChars({ text, className = "" }) {
  return Array.from(text).map((ch, idx) => (
    <span key={`${ch}-${idx}`} className={`story-type-char ${className}`}>
      {ch}
    </span>
  ));
}

function StabiloWord({ text, color = "#ffe14d" }) {
  return (
    <span className="stabilo-wrap relative mx-0.5 inline-block px-1.5 py-0.5 font-extrabold text-white">
      <span
        aria-hidden="true"
        className="stabilo-ink pointer-events-none absolute inset-0 -z-10 -rotate-1 rounded-[5px] border-2 border-[#1c1710] shadow-[2px_2px_0_#1c1710]"
        style={{ backgroundColor: color, transformOrigin: "left center" }}
      />
      <span className="stabilo-label relative z-10">
        <TypeChars text={text} />
      </span>
    </span>
  );
}

const HEADLINE_LINES = [
  "Dari dapur keluarga",
  "Purwokerto, langsung",
  "segar ke tanganmu.",
];

export default function StorySection() {
  const sectionRef = useRef(null);
  const pinStageRef = useRef(null);
  const badgeRef = useRef(null);
  const polaroidRef = useRef(null);
  const pushpinRef = useRef(null);
  const tapeLeftRef = useRef(null);
  const paperclipRef = useRef(null);
  const stickerRef = useRef(null);
  const cursorP1Ref = useRef(null);
  const cursorP2Ref = useRef(null);
  const storyTextColRef = useRef(null);
  const stickyGridRef = useRef(null);
  const yearCounterRef = useRef(null);
  const stampRef = useRef(null);

  const [stickerTilt, setStickerTilt] = useState({ x: 0, y: 0, rot: 6 });

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Desktop (>= 1024px): Full sequential storyboard (no floating orphan text!)
      mm.add(
        "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        () => {
          const lines = gsap.utils.toArray(".story-headline-line", sectionRef.current);
          const p1Chars = gsap.utils.toArray(".story-p1 .story-type-char", sectionRef.current);
          const p2Chars = gsap.utils.toArray(".story-p2 .story-type-char", sectionRef.current);
          const stabiloWraps = gsap.utils.toArray(".stabilo-wrap", sectionRef.current);
          const stickyCards = gsap.utils.toArray(".sticky-fact-card", sectionRef.current);
          const yearEl = yearCounterRef.current;

          const counterObj = { val: 2010 };

          gsap.set(badgeRef.current, { y: 20, scale: 0.8, opacity: 0 });
          gsap.set(polaroidRef.current, {
            transformOrigin: "50% 8px",
            y: -40,
            rotation: -7.5,
            opacity: 0,
          });
          gsap.set(pushpinRef.current, { y: -48, scale: 1.35, opacity: 0 });
          gsap.set(tapeLeftRef.current, {
            scale: 1.55,
            y: -18,
            opacity: 0,
            rotation: -22,
          });
          gsap.set(paperclipRef.current, { y: -36, rotation: 26, opacity: 0 });
          gsap.set(stickerRef.current, { scale: 0.4, y: 20, opacity: 0 });
          gsap.set(lines, { yPercent: 115 });
          gsap.set([...p1Chars, ...p2Chars], { opacity: 0 });
          gsap.set([cursorP1Ref.current, cursorP2Ref.current], { autoAlpha: 0 });
          stabiloWraps.forEach((wrap) => {
            const ink = wrap.querySelector(".stabilo-ink");
            const label = wrap.querySelector(".stabilo-label");
            if (ink) gsap.set(ink, { scaleX: 0, opacity: 0 });
            if (label) gsap.set(label, { color: "#fffdf5" });
          });
          gsap.set(stickyCards, { y: 20, scale: 1.1, opacity: 0 });
          if (stampRef.current) {
            gsap.set(stampRef.current, { scale: 2.5, rotation: -28, opacity: 0 });
          }

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: pinStageRef.current,
              start: "top top",
              end: "+=1180",
              pin: true,
              scrub: 0.4,
              invalidateOnRefresh: true,
            },
          });

          // 1. Badge pops + Polaroid enters & gets pinned with pendulum swing (0.00 -> 0.24)
          tl.to(
            badgeRef.current,
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.08,
              ease: "back.out(2)",
            },
            0
          )
            .to(
              polaroidRef.current,
              {
                y: 0,
                opacity: 1,
                rotation: 4.2,
                duration: 0.14,
                ease: "power2.out",
              },
              0.02
            )
            .to(
              pushpinRef.current,
              {
                y: 0,
                scale: 1,
                opacity: 1,
                duration: 0.1,
                ease: "back.out(2.2)",
              },
              0.08
            )
            .to(
              polaroidRef.current,
              { rotation: -2.2, duration: 0.11, ease: "sine.inOut" },
              0.16
            )
            .to(
              polaroidRef.current,
              { rotation: 1, duration: 0.1, ease: "sine.inOut" },
              0.27
            )
            .to(
              polaroidRef.current,
              { rotation: -0.5, duration: 0.12, ease: "sine.out" },
              0.37
            );

          // 2. Headline 3-line masked reveal + Washi tape, Paperclip & Sticker slap (0.06 -> 0.28)
          tl.to(
            lines,
            {
              yPercent: 0,
              stagger: 0.045,
              duration: 0.14,
              ease: "power3.out",
            },
            0.06
          )
            .to(
              tapeLeftRef.current,
              {
                scale: 1,
                y: 0,
                rotation: -14,
                opacity: 1,
                duration: 0.1,
                ease: "back.out(2.2)",
              },
              0.16
            )
            .to(
              paperclipRef.current,
              {
                y: 0,
                rotation: -10,
                opacity: 1,
                duration: 0.11,
                ease: "back.out(1.9)",
              },
              0.21
            )
            .to(
              stickerRef.current,
              {
                scale: 1,
                y: 0,
                opacity: 1,
                duration: 0.12,
                ease: "back.out(2.2)",
              },
              0.24
            )
            .to(
              stickerRef.current,
              { y: -12, duration: 0.62, ease: "none" },
              0.36
            );

          // 3. Scroll-driven Typewriter for Paragraph 1 ("CimoFood hadir...") (0.20 -> 0.42)
          tl.set(cursorP1Ref.current, { autoAlpha: 1 }, 0.2)
            .to(
              p1Chars,
              {
                opacity: 1,
                duration: 0.008,
                stagger: { amount: 0.2, ease: "none" },
              },
              0.2
            )
            .set(cursorP1Ref.current, { autoAlpha: 0 }, 0.415);

          // 4. Scroll-driven Typewriter for Paragraph 2 ("Kami memakai sistem...") (0.41 -> 0.60)
          tl.set(cursorP2Ref.current, { autoAlpha: 1 }, 0.415)
            .to(
              p2Chars,
              {
                opacity: 1,
                duration: 0.008,
                stagger: { amount: 0.18, ease: "none" },
              },
              0.415
            )
            .set(cursorP2Ref.current, { autoAlpha: 0 }, 0.605);

          // 5. Stabilo Highlighter sweep right after typing completes + high-contrast text flip (0.58 -> 0.72)
          stabiloWraps.forEach((wrap, idx) => {
            const ink = wrap.querySelector(".stabilo-ink");
            const label = wrap.querySelector(".stabilo-label");
            const at = 0.58 + idx * 0.045;
            if (ink) {
              tl.to(
                ink,
                {
                  scaleX: 1,
                  opacity: 1,
                  duration: 0.09,
                  ease: "power2.out",
                },
                at
              );
            }
            if (label) {
              tl.to(
                label,
                {
                  color: "#1c1710",
                  duration: 0.07,
                  ease: "none",
                },
                at + 0.015
              );
            }
          });

          // 6. Three Sticky Note Fact Cards slap onto the board + 2017 counter + RESMI stamp (0.68 -> 0.96)
          const noteRotations = [-2.2, 1.5, -1.8];
          stickyCards.forEach((card, idx) => {
            const startAt = 0.68 + idx * 0.08;
            tl.to(
              card,
              {
                y: 0,
                scale: 1,
                rotation: noteRotations[idx],
                opacity: 1,
                duration: 0.11,
                ease: "back.out(2)",
              },
              startAt
            );
          });

          if (yearEl) {
            tl.to(
              counterObj,
              {
                val: 2017,
                duration: 0.13,
                ease: "power2.out",
                onUpdate: () => {
                  yearEl.textContent = String(Math.round(counterObj.val));
                },
              },
              0.68
            );
          }

          if (stampRef.current) {
            tl.to(
              stampRef.current,
              {
                scale: 1,
                rotation: -11,
                opacity: 1,
                duration: 0.09,
                ease: "power4.in",
              },
              0.84
            )
              .to(
                stickyCards[1],
                { scale: 0.96, duration: 0.03, ease: "power2.out" },
                0.92
              )
              .to(
                stickyCards[1],
                { scale: 1, duration: 0.06, ease: "back.out(2.2)" },
                0.95
              );
          }
        }
      );

      // Mobile & Tablet (< 1024px): Independent per-block ScrollTriggers so every block
      // reveals immediately as it enters the mobile viewport (zero blank void, zero stuck elements!)
      mm.add(
        "(max-width: 1023px) and (prefers-reduced-motion: no-preference)",
        () => {
          const lines = gsap.utils.toArray(".story-headline-line", sectionRef.current);
          const allChars = gsap.utils.toArray(".story-type-char", sectionRef.current);
          const stabiloWraps = gsap.utils.toArray(".stabilo-wrap", sectionRef.current);
          const stickyCards = gsap.utils.toArray(".sticky-fact-card", sectionRef.current);
          const yearEl = yearCounterRef.current;
          const counterObj = { val: 2010 };

          gsap.set([cursorP1Ref.current, cursorP2Ref.current], {
            display: "none",
          });
          gsap.set(allChars, { opacity: 0 });
          stabiloWraps.forEach((wrap) => {
            const ink = wrap.querySelector(".stabilo-ink");
            const label = wrap.querySelector(".stabilo-label");
            if (ink) gsap.set(ink, { scaleX: 0, opacity: 0 });
            if (label) gsap.set(label, { color: "#fffdf5" });
          });

          // Block 1: Polaroid + Pushpin + Tape + Paperclip
          const photoTl = gsap.timeline({
            scrollTrigger: {
              trigger: polaroidRef.current,
              start: "top 86%",
              once: true,
            },
          });
          photoTl
            .from(polaroidRef.current, {
              y: -20,
              rotation: -4,
              opacity: 0,
              duration: 0.45,
              ease: "back.out(1.6)",
            })
            .from(
              [pushpinRef.current, tapeLeftRef.current, paperclipRef.current],
              {
                scale: 1.35,
                opacity: 0,
                stagger: 0.06,
                duration: 0.28,
                ease: "back.out(2)",
              },
              "-=0.25"
            );

          // Block 2: Badge + Headline + Snappy Typewriter + Stabilo
          const textTl = gsap.timeline({
            scrollTrigger: {
              trigger: storyTextColRef.current,
              start: "top 88%",
              once: true,
            },
          });
          textTl
            .from(badgeRef.current, {
              y: 14,
              scale: 0.88,
              opacity: 0,
              duration: 0.3,
              ease: "back.out(2)",
            })
            .from(
              lines,
              {
                yPercent: 105,
                stagger: 0.06,
                duration: 0.38,
                ease: "power3.out",
              },
              "-=0.18"
            )
            .to(
              allChars,
              {
                opacity: 1,
                duration: 0.01,
                stagger: { amount: 0.55, ease: "none" },
              },
              "-=0.1"
            );

          stabiloWraps.forEach((wrap, idx) => {
            const ink = wrap.querySelector(".stabilo-ink");
            const label = wrap.querySelector(".stabilo-label");
            if (ink) {
              textTl.to(
                ink,
                { scaleX: 1, opacity: 1, duration: 0.22, ease: "power2.out" },
                idx === 0 ? "-=0.05" : "-=0.1"
              );
            }
            if (label) {
              textTl.to(label, { color: "#1c1710", duration: 0.18 }, "<");
            }
          });

          // Block 3: 3 Sticky Notes + 2017 Counter + RESMI Stamp (triggers as grid enters view!)
          const cardsTl = gsap.timeline({
            scrollTrigger: {
              trigger: stickyGridRef.current,
              start: "top 90%",
              once: true,
            },
          });
          cardsTl.from(stickyCards, {
            y: 22,
            scale: 1.08,
            opacity: 0,
            stagger: 0.09,
            duration: 0.36,
            ease: "back.out(1.7)",
          });

          if (yearEl) {
            cardsTl.to(
              counterObj,
              {
                val: 2017,
                duration: 0.4,
                ease: "power2.out",
                onUpdate: () => {
                  yearEl.textContent = String(Math.round(counterObj.val));
                },
              },
              0.05
            );
          }

          if (stampRef.current) {
            cardsTl.from(
              stampRef.current,
              {
                scale: 2.2,
                rotation: -26,
                opacity: 0,
                duration: 0.28,
                ease: "power4.in",
              },
              0.24
            );
          }
        }
      );

      // Reduced motion fallback: ensure stabilo text stays high-contrast dark on yellow/orange
      mm.add("(prefers-reduced-motion: reduce)", () => {
        const labels = gsap.utils.toArray(".stabilo-label", sectionRef.current);
        gsap.set(labels, { color: "#1c1710" });
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const handlePolaroidHover = () => {
    if (
      !polaroidRef.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    gsap.fromTo(
      polaroidRef.current,
      { rotation: -2.8 },
      {
        rotation: 0,
        duration: 1.15,
        ease: "elastic.out(1.15, 0.32)",
        overwrite: "auto",
      }
    );
  };

  const handlePhotoAreaMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setStickerTilt({
      x: Math.round(relX * 14),
      y: Math.round(relY * 12),
      rot: Math.round(6 + relX * 14),
    });
  };

  const handlePhotoAreaLeave = () => {
    setStickerTilt({ x: 0, y: 0, rot: 6 });
  };

  return (
    <section
      id="cerita"
      ref={sectionRef}
      className="relative mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8 lg:py-8"
    >
      <div
        ref={pinStageRef}
        className="flex flex-col justify-center lg:min-h-[100svh] lg:pt-[72px]"
      >
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
          {/* LEFT: Pinned Polaroid Frame */}
          <div
            className="relative pt-6 lg:col-span-6 lg:pt-4"
            onMouseEnter={handlePolaroidHover}
            onMouseMove={handlePhotoAreaMove}
            onMouseLeave={handlePhotoAreaLeave}
          >
            <div
              ref={pushpinRef}
              className="pointer-events-none absolute -top-2 left-1/2 z-40 -translate-x-1/2 will-change-transform sm:-top-3"
            >
              <PushpinSvg />
            </div>

            <div
              ref={polaroidRef}
              style={{ transformOrigin: "50% 8px" }}
              className="brutal-card-lg relative rounded-2xl bg-[#fffdf5] p-3.5 pb-5 sm:p-4 sm:pb-6 will-change-transform"
            >
              <div
                ref={tapeLeftRef}
                aria-hidden="true"
                className="pointer-events-none absolute -top-4 -left-5 z-30 h-9 w-28 -rotate-14 border-[3px] border-[#1c1710] bg-[#ffe14d]/95 shadow-[3px_3px_0_#1c1710] will-change-transform"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(28,23,16,0.12) 8px, rgba(28,23,16,0.12) 12px)",
                }}
              />

              <div
                ref={paperclipRef}
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-7 left-5 z-30 -rotate-10 will-change-transform"
              >
                <PaperclipSvg className="h-14 w-9 drop-shadow-[3px_4px_0_rgba(28,23,16,0.4)]" />
              </div>

              <div className="relative overflow-hidden rounded-xl border-[4px] border-[#1c1710] bg-[#f2e8d5]">
                <img
                  src="/images/hero-cimoring.jpg"
                  alt="Keripik Cimoring renyah keluar dari kemasan pouch kraft UMKM Purwokerto"
                  width={1200}
                  height={900}
                  fetchPriority="high"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
              </div>

              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[#1c1710]">
                <span className="font-display text-xs font-black tracking-tight sm:text-sm">
                  UMKM CIMORING • PURWOKERTO
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#1c1710] bg-[#dcfce7] px-2.5 py-0.5 text-xs font-bold text-[#14532d]">
                  <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.5} />
                  Halal & PIRT Dinkes
                </span>
              </div>

              <div
                ref={stickerRef}
                className="pointer-events-none absolute -top-5 -right-2 z-30 sm:-right-5 will-change-transform"
              >
                <div
                  className="font-display rounded-xl border-4 border-[#1c1710] bg-[#ffe14d] px-4 py-2 text-center text-xs font-black text-[#1c1710] shadow-[6px_6px_0_#1c1710] transition-transform duration-200 ease-out sm:text-sm"
                  style={{
                    transform: `translate3d(${stickerTilt.x}px, ${stickerTilt.y}px, 0) rotate(${stickerTilt.rot}deg)`,
                  }}
                >
                  SEJAK
                  <br />
                  <span className="text-lg sm:text-2xl">2017</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Badge, Kinetic Headline, Typewriter Copy, Stabilo & 3 Sticky Notes */}
          <div ref={storyTextColRef} className="lg:col-span-6">
            <div
              ref={badgeRef}
              className="font-display inline-flex items-center gap-2 rounded-full border-[3px] border-[#1c1710] bg-[#ff6b35] px-4 py-1.5 text-xs font-black text-[#1c1710] shadow-[4px_4px_0_#1c1710] will-change-transform"
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={2.6} />
              CERITA DI BALIK KEMASAN
            </div>

            <h2 className="font-display mt-5 text-2xl leading-[1.08] font-black tracking-tight text-white sm:text-4xl lg:text-[2.25rem] xl:text-[2.45rem]">
              {HEADLINE_LINES.map((line) => (
                <span key={line} className="block overflow-hidden py-0.5">
                  <span className="story-headline-line block will-change-transform">
                    {line}
                  </span>
                </span>
              ))}
            </h2>

            {/* Typewriter Paragraph 1 */}
            <p className="story-p1 font-display mt-5 text-[13px] font-normal leading-[1.75] text-[#dbe4ff] sm:text-[14.5px]">
              <strong className="font-bold text-[#ffe14d]">
                <TypeChars text="CimoFood" />
              </strong>
              <TypeChars text=" hadir menghubungkan langsung camilan legendaris " />
              <StabiloWord text="UMKM Cimoring" color="#ffe14d" />
              <TypeChars text="—usaha keluarga di Purwokerto yang berdiri sejak 2017—ke pecinta keripik gurih tanpa terpotong biaya komisi platform marketplace." />
              <span
                ref={cursorP1Ref}
                aria-hidden="true"
                className="ml-1 inline-block h-[1.05em] w-[3px] translate-y-[2px] bg-[#ffe14d] align-baseline"
              />
            </p>

            {/* Typewriter Paragraph 2 */}
            <p className="story-p2 font-display mt-3.5 text-xs font-normal leading-[1.75] text-[#dbe4ff]/95 sm:text-[13.5px]">
              <TypeChars text="Kami memakai sistem " />
              <StabiloWord text="pre-order" color="#ff6b35" />
              <TypeChars text=" yang jujur dan praktis: kamu cukup tanya stok dan kirim draft pesan lewat WhatsApp, tim kami mengambilkan produk paling segar langsung dari rumah produksi, lalu serah terima langsung dengan " />
              <StabiloWord text="pembayaran COD" color="#ffe14d" />
              <TypeChars text="." />
              <span
                ref={cursorP2Ref}
                aria-hidden="true"
                className="ml-1 inline-block h-[1.05em] w-[3px] translate-y-[2px] bg-[#ffe14d] align-baseline"
              />
            </p>

            {/* 3 Tactile Sticky Note Fact Cards */}
            <div ref={stickyGridRef} className="mt-9 grid gap-5 sm:grid-cols-3 sm:gap-4">
              {STORY_FACTS.map((fact, idx) => (
                <div
                  key={fact.value}
                  className="sticky-fact-card brutal-panel group relative rounded-xl p-4 pt-5 text-[#1c1710] transition-transform duration-200 hover:z-20 hover:-translate-y-2 hover:rotate-0 will-change-transform"
                  style={{
                    backgroundColor:
                      idx === 0 ? "#ffe14d" : idx === 1 ? "#fffdf5" : "#ff6b35",
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2.5 left-1/2 h-4 w-12 -translate-x-1/2 -rotate-2 border-2 border-[#1c1710] bg-[#fffdf5]/90"
                  />

                  {idx === 1 && (
                    <span
                      ref={stampRef}
                      aria-hidden="true"
                      className="font-display pointer-events-none absolute -top-3 -right-2 z-20 rounded-md border-[3px] border-[#14532d] bg-[#dcfce7] px-2 py-0.5 text-[10px] font-black tracking-wider text-[#14532d] shadow-[2px_2px_0_#14532d] will-change-transform"
                    >
                      RESMI ✓
                    </span>
                  )}

                  <div className="font-display tabular-nums text-base font-black leading-tight sm:text-[17px]">
                    {idx === 0 ? (
                      <span ref={yearCounterRef}>2017</span>
                    ) : (
                      fact.value
                    )}
                  </div>
                  <div className="font-display mt-1.5 text-[10px] font-bold uppercase tracking-wide text-[#1c1710]/85">
                    {fact.label}
                  </div>
                  <p className="font-display mt-2 text-[11px] font-normal leading-[1.55] text-[#1c1710]/90">
                    {fact.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
