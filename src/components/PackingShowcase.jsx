"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { PACKING_LAYERS } from "@/lib/constants";
import {
  BLUR,
  SPRING,
  TRANSITION,
  getPressProps,
  useIsDesktopLg,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";

const SOP_BEATS = [
  { id: 0, label: "01", targetP: 0.08 },
  { id: 1, label: "02", targetP: 0.31 },
  { id: 2, label: "03", targetP: 0.53 },
  { id: 3, label: "04", targetP: 0.74 },
  { id: 4, label: "Ringkasan", targetP: 0.94 },
];

function beatFromProgress(p) {
  if (p < 0.2) return 0;
  if (p < 0.42) return 1;
  if (p < 0.64) return 2;
  if (p < 0.84) return 3;
  return 4;
}

export function PackingShowcase() {
  const trackRef = useRef(null);
  const tabRefs = useRef([]);
  const lastBeatRef = useRef(0);

  const isDesktopLg = useIsDesktopLg();
  const reduceMotion = useSafeReducedMotion();

  const [sopBeat, setSopBeat] = useState(0);
  const [direction, setDirection] = useState(1);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start 72px", "end end"],
  });

  const rawProgress = useMotionValue(SOP_BEATS[0].targetP);
  const smoothP = useSpring(rawProgress, {
    stiffness: 200,
    damping: 32,
    mass: 0.35,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (!isDesktopLg || reduceMotion) return;
    rawProgress.set(latest);
    const nextBeat = beatFromProgress(latest);
    if (nextBeat !== lastBeatRef.current) {
      setDirection(nextBeat > lastBeatRef.current ? 1 : -1);
      lastBeatRef.current = nextBeat;
      setSopBeat(nextBeat);
    }
  });

  useEffect(() => {
    if (reduceMotion) {
      rawProgress.jump(SOP_BEATS[sopBeat].targetP);
      return;
    }
    if (!isDesktopLg) {
      rawProgress.set(SOP_BEATS[sopBeat].targetP);
    }
  }, [isDesktopLg, reduceMotion, sopBeat, rawProgress]);

  const handleSelectBeat = useCallback(
    (beatIdx, shouldFocus = false) => {
      const bounded = Math.max(0, Math.min(SOP_BEATS.length - 1, beatIdx));
      if (shouldFocus) {
        tabRefs.current[bounded]?.focus();
      }

      if (bounded !== lastBeatRef.current) {
        setDirection(bounded > lastBeatRef.current ? 1 : -1);
        lastBeatRef.current = bounded;
        setSopBeat(bounded);
      }

      if (isDesktopLg && !reduceMotion && trackRef.current) {
        const headerOffset = 72;
        const rect = trackRef.current.getBoundingClientRect();
        const docTop = rect.top + window.scrollY;
        const startY = docTop - headerOffset;
        const scrollable = Math.max(
          1,
          trackRef.current.offsetHeight - window.innerHeight + headerOffset
        );
        const y = startY + SOP_BEATS[bounded].targetP * scrollable;
        window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      }
    },
    [isDesktopLg, reduceMotion]
  );

  function handleTabKeyDown(e, currentIdx) {
    const total = SOP_BEATS.length;
    let nextIdx = null;
    if (e.key === "ArrowRight") nextIdx = (currentIdx + 1) % total;
    if (e.key === "ArrowLeft") nextIdx = (currentIdx - 1 + total) % total;
    if (e.key === "Home") nextIdx = 0;
    if (e.key === "End") nextIdx = total - 1;
    if (nextIdx === null) return;

    e.preventDefault();
    handleSelectBeat(nextIdx, true);
  }

  const camScale = useTransform(
    smoothP,
    [0, 0.2, 0.42, 0.64, 0.84, 1],
    [1.34, 1.18, 1.08, 1.01, 0.95, 0.95]
  );
  const camY = useTransform(
    smoothP,
    [0, 0.2, 0.42, 0.64, 1],
    [40, 10, 0, 0, 0]
  );
  const progressBarScale = useTransform(smoothP, [0, 1], [0.08, 1]);

  const sealerOpacity = useTransform(smoothP, [0, 0.03, 0.14, 0.2], [1, 1, 1, 0]);
  const sealerY = useTransform(smoothP, [0, 0.06, 0.15, 0.2], [-12, 0, 0, -26]);
  const l1Draw = useTransform(smoothP, [0.01, 0.08], [0.35, 1]);

  const l2Opacity = useTransform(smoothP, [0.2, 0.27], [0, 1]);
  const l2LeftX = useTransform(smoothP, [0.2, 0.29], [-54, 0]);
  const l2RightX = useTransform(smoothP, [0.2, 0.29], [54, 0]);
  const l2ArrowDraw = useTransform(smoothP, [0.24, 0.31], [0, 1]);

  const l3Opacity = useTransform(smoothP, [0.42, 0.48], [0, 1]);
  const l3Scale = useTransform(smoothP, [0.42, 0.5], [1.08, 1]);
  const l3Draw = useTransform(smoothP, [0.42, 0.51], [0, 1]);
  const l3TapeOpacity = useTransform(smoothP, [0.47, 0.53], [0, 1]);
  const l3TapeY = useTransform(smoothP, [0.47, 0.53], [-10, 0]);

  const l4Opacity = useTransform(smoothP, [0.64, 0.7], [0, 1]);
  const l4Scale = useTransform(smoothP, [0.64, 0.71], [1.05, 1]);
  const l4StampOpacity = useTransform(smoothP, [0.67, 0.72], [0, 1]);
  const l4StampScale = useTransform(smoothP, [0.67, 0.72], [1.1, 1]);

  const overviewOpacity = useTransform(smoothP, [0.84, 0.9], [0, 1]);
  const overviewDraw = useTransform(smoothP, [0.85, 0.92], [0, 1]);

  const activeLayer = sopBeat < 4 ? PACKING_LAYERS[sopBeat] : null;
  const pressProps = getPressProps(reduceMotion);

  return (
    <section
      id="sop-kemasan"
      ref={trackRef}
      aria-labelledby="sop-heading"
      className={`bg-canvas ${
        isDesktopLg && !reduceMotion ? "relative lg:h-[170svh]" : "relative"
      }`}
    >
      <div
        className={
          isDesktopLg && !reduceMotion
            ? "lg:sticky lg:top-[72px] py-10 lg:py-9"
            : "py-10 sm:py-12"
        }
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h2
                id="sop-heading"
                className="font-display text-3xl font-bold tracking-[-0.02em] text-ink text-balance sm:text-4xl"
              >
                Kemasan Empat Lapis Agar Tiba Utuh dan Renyah
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted sm:text-base">
                Empat lapisan pelindung memastikan keripik tetap utuh sampai
                tujuan (biaya packing Rp2.000/pesanan).
              </p>
            </div>

            <div
              className="flex flex-wrap gap-1.5 md:shrink-0"
              role="tablist"
              aria-label="Tahap SOP kemasan empat lapis"
            >
              {SOP_BEATS.map((b) => {
                const active = sopBeat === b.id;
                return (
                  <motion.button
                    key={b.id}
                    ref={(el) => {
                      tabRefs.current[b.id] = el;
                    }}
                    id={`sop-tab-${b.id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls={`sop-panel-${b.id}`}
                    tabIndex={active ? 0 : -1}
                    onClick={() => handleSelectBeat(b.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, b.id)}
                    {...pressProps}
                    className={`relative min-h-11 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-ink text-canvas"
                        : "border-control bg-surface text-ink hover:bg-sand"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sop-active-tab"
                        transition={SPRING.selection}
                        className="absolute inset-0 rounded-full bg-ink"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{b.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-12 md:items-center lg:gap-8">
            <div className="md:col-span-6">
              <div className="relative mx-auto max-w-lg overflow-hidden rounded-2xl border border-control bg-surface md:max-w-none">
                <div className="h-1.5 w-full bg-sand" aria-hidden="true">
                  <motion.div
                    className="h-full w-full origin-left bg-forest"
                    style={{ scaleX: progressBarScale }}
                  />
                </div>

                <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface">
                  <motion.div
                    className="h-full w-full origin-center"
                    style={
                      reduceMotion ? undefined : { scale: camScale, y: camY }
                    }
                  >
                    <svg
                      viewBox="0 0 480 360"
                      className="h-full w-full"
                      role="img"
                      aria-label="Diagram perakitan kemasan empat lapis CimoFood"
                    >
                      <defs>
                        <pattern
                          id="sop-bubble-grid"
                          width="16"
                          height="16"
                          patternUnits="userSpaceOnUse"
                        >
                          <circle
                            cx="8"
                            cy="8"
                            r="5.5"
                            fill="var(--sop-bubble-bg)"
                            fillOpacity="0.6"
                            stroke="var(--sop-green)"
                            strokeOpacity="0.45"
                            strokeWidth="1"
                          />
                        </pattern>
                        <pattern
                          id="sop-kraft-flute"
                          width="6"
                          height="20"
                          patternUnits="userSpaceOnUse"
                        >
                          <line
                            x1="3"
                            y1="0"
                            x2="3"
                            y2="20"
                            stroke="var(--sop-bubble-dot)"
                            strokeOpacity="0.45"
                            strokeWidth="1.2"
                          />
                        </pattern>
                      </defs>

                      <line
                        x1="48"
                        y1="316"
                        x2="432"
                        y2="316"
                        stroke="var(--sop-grid)"
                        strokeWidth="2"
                      />

                      <motion.g
                        style={{
                          opacity: l4Opacity,
                          scale: reduceMotion ? 1 : l4Scale,
                          transformOrigin: "240px 180px",
                        }}
                      >
                        <rect
                          x="96"
                          y="48"
                          width="288"
                          height="264"
                          rx="22"
                          fill="url(#sop-bubble-grid)"
                          stroke="var(--sop-green)"
                          strokeWidth="2"
                          strokeDasharray="7 5"
                        />
                      </motion.g>

                      <motion.g
                        style={{
                          opacity: l3Opacity,
                          scale: reduceMotion ? 1 : l3Scale,
                          transformOrigin: "240px 180px",
                        }}
                      >
                        <rect
                          x="116"
                          y="66"
                          width="248"
                          height="228"
                          rx="12"
                          fill="var(--sop-kraft)"
                          fillOpacity="0.52"
                        />
                        <motion.rect
                          x="116"
                          y="66"
                          width="248"
                          height="228"
                          rx="12"
                          fill="none"
                          stroke="var(--sop-kraft-stroke)"
                          strokeWidth="2.5"
                          style={{ pathLength: l3Draw }}
                        />
                        <motion.line
                          x1="116"
                          y1="96"
                          x2="364"
                          y2="96"
                          stroke="var(--sop-kraft-stroke)"
                          strokeOpacity="0.48"
                          strokeWidth="1.5"
                          style={{ pathLength: l3Draw }}
                        />
                        <motion.line
                          x1="116"
                          y1="264"
                          x2="364"
                          y2="264"
                          stroke="var(--sop-kraft-stroke)"
                          strokeOpacity="0.48"
                          strokeWidth="1.5"
                          style={{ pathLength: l3Draw }}
                        />
                      </motion.g>

                      <motion.g
                        style={{
                          opacity: l3TapeOpacity,
                          y: reduceMotion ? 0 : l3TapeY,
                        }}
                      >
                        <rect
                          x="184"
                          y="59"
                          width="112"
                          height="14"
                          rx="3"
                          fill="var(--sop-amber)"
                        />
                      </motion.g>

                      <motion.g
                        style={{
                          opacity: l2Opacity,
                          x: reduceMotion ? 0 : l2LeftX,
                        }}
                      >
                        <rect
                          x="134"
                          y="82"
                          width="24"
                          height="196"
                          rx="4"
                          fill="var(--sop-kraft-strong)"
                          stroke="var(--sop-ink)"
                          strokeWidth="2"
                        />
                        <rect
                          x="137"
                          y="86"
                          width="18"
                          height="188"
                          fill="url(#sop-kraft-flute)"
                        />
                      </motion.g>
                      <motion.g
                        style={{
                          opacity: l2Opacity,
                          x: reduceMotion ? 0 : l2RightX,
                        }}
                      >
                        <rect
                          x="322"
                          y="82"
                          width="24"
                          height="196"
                          rx="4"
                          fill="var(--sop-kraft-strong)"
                          stroke="var(--sop-ink)"
                          strokeWidth="2"
                        />
                        <rect
                          x="325"
                          y="86"
                          width="18"
                          height="188"
                          fill="url(#sop-kraft-flute)"
                        />
                      </motion.g>
                      <motion.g style={{ opacity: l2Opacity }}>
                        <motion.path
                          d="M114 180 L128 180 M123 175 L129 180 L123 185"
                          fill="none"
                          stroke="var(--sop-green)"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          style={{ pathLength: l2ArrowDraw }}
                        />
                        <motion.path
                          d="M366 180 L352 180 M357 175 L351 180 L357 185"
                          fill="none"
                          stroke="var(--sop-green)"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          style={{ pathLength: l2ArrowDraw }}
                        />
                      </motion.g>

                      <g>
                        <path
                          d="M174 84 H306 L312 268 C312 274 307 278 301 278 H179 C173 278 168 274 168 268 Z"
                          fill="var(--sop-bg)"
                          stroke="var(--sop-ink)"
                          strokeWidth="2.5"
                        />
                        <rect
                          x="184"
                          y="134"
                          width="112"
                          height="104"
                          rx="8"
                          fill="var(--sop-card)"
                          stroke="var(--sop-border)"
                          strokeWidth="1.5"
                        />
                        <circle cx="240" cy="170" r="14" fill="#C83E2B" />
                        <text
                          x="240"
                          y="206"
                          textAnchor="middle"
                          fontFamily="Georgia, serif"
                          fontSize="15"
                          fontWeight="700"
                          fill="var(--sop-ink)"
                        >
                          CIMORING
                        </text>
                        <text
                          x="240"
                          y="223"
                          textAnchor="middle"
                          fontFamily="sans-serif"
                          fontSize="10"
                          fontWeight="600"
                          fill="var(--sop-muted)"
                        >
                          HALAL · PIRT
                        </text>
                      </g>

                      <motion.line
                        x1="175"
                        y1="96"
                        x2="305"
                        y2="96"
                        stroke="var(--sop-green)"
                        strokeWidth="10"
                        strokeLinecap="round"
                        style={{ pathLength: l1Draw }}
                      />
                      <motion.g
                        style={{
                          opacity: sealerOpacity,
                          y: reduceMotion ? 0 : sealerY,
                        }}
                      >
                        <rect
                          x="156"
                          y="66"
                          width="168"
                          height="22"
                          rx="5"
                          fill="var(--sop-sealer-fill)"
                        />
                        <rect
                          x="172"
                          y="86"
                          width="136"
                          height="4"
                          rx="1"
                          fill="#C83E2B"
                        />
                        <text
                          x="240"
                          y="81"
                          textAnchor="middle"
                          fontFamily="sans-serif"
                          fontSize="10"
                          fontWeight="700"
                          fill="var(--sop-sealer-text)"
                        >
                          MESIN SEALER
                        </text>
                      </motion.g>

                      <motion.g
                        style={{
                          opacity: l4StampOpacity,
                          scale: reduceMotion ? 1 : l4StampScale,
                          transformOrigin: "335px 278px",
                        }}
                      >
                        <rect
                          x="264"
                          y="262"
                          width="142"
                          height="32"
                          rx="6"
                          fill="#1F4E3D"
                        />
                        <text
                          x="335"
                          y="282"
                          textAnchor="middle"
                          fontFamily="sans-serif"
                          fontSize="11"
                          fontWeight="700"
                          fill="#FFFFFF"
                        >
                          SIAP KIRIM · FOTO BUKTI
                        </text>
                      </motion.g>

                      <motion.g style={{ opacity: overviewOpacity }}>
                        <motion.line
                          x1="240"
                          y1="53"
                          x2="240"
                          y2="92"
                          stroke="var(--sop-green)"
                          strokeWidth="1.8"
                          style={{ pathLength: overviewDraw }}
                        />
                        <circle cx="240" cy="40" r="13" fill="var(--sop-green)" />
                        <text
                          x="240"
                          y="44"
                          textAnchor="middle"
                          fontFamily="sans-serif"
                          fontSize="11"
                          fontWeight="700"
                          fill="var(--sop-ink-inverse)"
                        >
                          1
                        </text>

                        <motion.line
                          x1="85"
                          y1="180"
                          x2="134"
                          y2="180"
                          stroke="var(--sop-amber)"
                          strokeWidth="1.8"
                          style={{ pathLength: overviewDraw }}
                        />
                        <circle cx="72" cy="180" r="13" fill="var(--sop-amber)" />
                        <text
                          x="72"
                          y="184"
                          textAnchor="middle"
                          fontFamily="sans-serif"
                          fontSize="11"
                          fontWeight="700"
                          fill="var(--sop-ink-inverse)"
                        >
                          2
                        </text>

                        <motion.line
                          x1="395"
                          y1="128"
                          x2="364"
                          y2="128"
                          stroke="var(--sop-kraft-stroke)"
                          strokeWidth="1.8"
                          style={{ pathLength: overviewDraw }}
                        />
                        <circle
                          cx="408"
                          cy="128"
                          r="13"
                          fill="var(--sop-kraft-stroke)"
                        />
                        <text
                          x="408"
                          y="132"
                          textAnchor="middle"
                          fontFamily="sans-serif"
                          fontSize="11"
                          fontWeight="700"
                          fill="var(--sop-ink-inverse)"
                        >
                          3
                        </text>

                        <motion.line
                          x1="395"
                          y1="224"
                          x2="384"
                          y2="224"
                          stroke="var(--sop-ink)"
                          strokeWidth="1.8"
                          style={{ pathLength: overviewDraw }}
                        />
                        <circle cx="408" cy="224" r="13" fill="var(--sop-ink)" />
                        <text
                          x="408"
                          y="228"
                          textAnchor="middle"
                          fontFamily="sans-serif"
                          fontSize="11"
                          fontWeight="700"
                          fill="var(--sop-ink-inverse)"
                        >
                          4
                        </text>
                      </motion.g>
                    </svg>
                  </motion.div>
                </div>
              </div>
            </div>

            <div className="md:col-span-6">
              <div
                id={`sop-panel-${sopBeat}`}
                role="tabpanel"
                aria-labelledby={`sop-tab-${sopBeat}`}
                className="overflow-x-clip rounded-2xl border border-forest bg-surface p-6 sm:p-7"
              >
                <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                  {activeLayer ? (
                    <motion.article
                      key={`sop-step-${activeLayer.step}`}
                      custom={direction}
                      initial={
                        reduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: direction * 18, filter: BLUR.panel }
                      }
                      animate={
                        reduceMotion
                          ? { opacity: 1 }
                          : { opacity: 1, x: 0, filter: "blur(0px)" }
                      }
                      exit={
                        reduceMotion
                          ? { opacity: 0, transition: TRANSITION.panelOut }
                          : {
                              opacity: 0,
                              x: direction * -16,
                              filter: BLUR.panel,
                              transition: TRANSITION.panelOut,
                            }
                      }
                      transition={TRANSITION.panelIn}
                    >
                      <span className="inline-flex w-fit items-center rounded-full bg-forest px-3.5 py-1 text-xs font-semibold text-white tabular-nums">
                        Tahap {Number(activeLayer.step)} dari 4
                      </span>
                      <h3 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">
                        {Number(activeLayer.step)}. {activeLayer.title}
                      </h3>
                      <p className="mt-3 text-base leading-relaxed text-muted">
                        {activeLayer.detail}
                      </p>

                      <div className="mt-6 flex items-center justify-between border-t border-subtle pt-4">
                        <span className="text-xs font-semibold text-muted tabular-nums">
                          Lapis {Number(activeLayer.step)} / 4
                        </span>
                        <motion.button
                          type="button"
                          onClick={() => handleSelectBeat(sopBeat + 1)}
                          {...pressProps}
                          className="min-h-11 inline-flex items-center gap-1.5 rounded-md border border-control bg-canvas px-3.5 text-xs font-semibold text-ink hover:bg-sand transition-colors"
                        >
                          <span>
                            {sopBeat < 3 ? "Lihat Lapis Berikutnya" : "Lihat Ringkasan 1-4"}
                          </span>
                        </motion.button>
                      </div>
                    </motion.article>
                  ) : (
                    <motion.div
                      key="sop-summary"
                      custom={direction}
                      initial={
                        reduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: direction * 18, filter: BLUR.panel }
                      }
                      animate={
                        reduceMotion
                          ? { opacity: 1 }
                          : { opacity: 1, x: 0, filter: "blur(0px)" }
                      }
                      exit={
                        reduceMotion
                          ? { opacity: 0, transition: TRANSITION.panelOut }
                          : {
                              opacity: 0,
                              x: direction * -16,
                              filter: BLUR.panel,
                              transition: TRANSITION.panelOut,
                            }
                      }
                      transition={TRANSITION.panelIn}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-3">
                        <h3 className="font-display text-xl font-bold text-ink">
                          Ringkasan Lengkap SOP 1 sampai 4
                        </h3>
                        <span className="rounded-full bg-forest px-3 py-1 text-xs font-semibold text-white">
                          Siap Kirim
                        </span>
                      </div>

                      <ol className="mt-4 space-y-3">
                        {PACKING_LAYERS.map((layer, idx) => (
                          <motion.li
                            key={layer.step}
                            initial={
                              reduceMotion ? false : { opacity: 0, y: 8 }
                            }
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              ...TRANSITION.reveal,
                              delay: reduceMotion ? 0 : idx * 0.05,
                            }}
                            className="flex items-start gap-3 text-sm"
                          >
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-sand font-bold text-ink tabular-nums">
                              {Number(layer.step)}.
                            </span>
                            <div>
                              <p className="font-semibold text-ink">
                                {layer.title}
                              </p>
                              <p className="mt-0.5 leading-relaxed text-muted">
                                {layer.detail}
                              </p>
                            </div>
                          </motion.li>
                        ))}
                      </ol>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
