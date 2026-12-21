"use client";

import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { EASE, SPRING, useSafeReducedMotion } from "@/lib/motion-tokens";

function drawProps(reduceMotion, delay = 0) {
  if (reduceMotion) return {};
  return {
    initial: { pathLength: 0, opacity: 0 },
    whileInView: { pathLength: 1, opacity: 1 },
    viewport: { once: true, amount: 0.08 },
    transition: { duration: 0.95, delay, ease: EASE.out },
  };
}

function CimoringCrispSvg({ stroke, accent, reduceMotion, className }) {
  return (
    <svg
      viewBox="0 0 320 320"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d="M58 148 C46 92, 102 44, 166 48 C230 52, 276 96, 268 158 C260 220, 206 266, 138 258 C84 252, 68 196, 58 148 Z"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...drawProps(reduceMotion, 0)}
      />
      <motion.path
        d="M84 150 C78 108, 120 74, 168 78 C214 82, 244 114, 238 158 C232 202, 192 232, 144 226 C106 222, 90 184, 84 150 Z"
        stroke={stroke}
        strokeWidth="1.15"
        strokeDasharray="6 6"
        strokeLinecap="round"
        {...drawProps(reduceMotion, 0.14)}
      />
      <motion.path
        d="M114 134 C132 116, 164 114, 186 126 M124 176 C146 190, 178 188, 202 170"
        stroke={stroke}
        strokeWidth="1.15"
        strokeLinecap="round"
        {...drawProps(reduceMotion, 0.24)}
      />
      <motion.path
        d="M196 226 C224 214, 268 220, 286 248 C300 270, 282 300, 248 298 C216 296, 186 270, 196 226 Z"
        stroke={stroke}
        strokeWidth="1.35"
        strokeLinecap="round"
        {...drawProps(reduceMotion, 0.2)}
      />
      <circle cx="144" cy="148" r="2.6" fill={accent} fillOpacity="0.65" />
      <circle cx="176" cy="156" r="2" fill={accent} fillOpacity="0.55" />
      <circle cx="158" cy="126" r="1.8" fill={stroke} />
      <circle cx="192" cy="142" r="2.2" fill={accent} fillOpacity="0.5" />
      <circle cx="242" cy="256" r="2.2" fill={accent} fillOpacity="0.55" />
      <circle cx="258" cy="272" r="1.6" fill={stroke} />
    </svg>
  );
}

function ChiliSprigSvg({ stroke, accent, reduceMotion, className }) {
  return (
    <svg
      viewBox="0 0 280 300"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d="M112 42 C116 64, 108 82, 92 98"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        {...drawProps(reduceMotion, 0)}
      />
      <motion.path
        d="M78 96 C92 92, 106 96, 114 108 C144 134, 174 188, 166 244 C162 264, 144 268, 134 252 C122 232, 118 192, 96 156 C78 128, 66 106, 78 96 Z"
        stroke={stroke}
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...drawProps(reduceMotion, 0.1)}
      />
      <motion.path
        d="M102 126 C124 148, 142 186, 144 226"
        stroke={accent}
        strokeOpacity="0.65"
        strokeWidth="1.15"
        strokeLinecap="round"
        {...drawProps(reduceMotion, 0.24)}
      />
      <motion.path
        d="M96 86 C72 68, 44 68, 28 84 C44 102, 72 104, 96 86 Z"
        stroke={stroke}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...drawProps(reduceMotion, 0.16)}
      />
      <motion.path
        d="M112 72 C136 52, 168 48, 192 62 C178 86, 144 92, 112 72 Z"
        stroke={stroke}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...drawProps(reduceMotion, 0.2)}
      />
      <motion.path
        d="M42 84 C60 82, 78 84, 92 86 M118 70 C140 66, 164 64, 184 64"
        stroke={stroke}
        strokeWidth="1"
        strokeLinecap="round"
        {...drawProps(reduceMotion, 0.3)}
      />
      <circle cx="206" cy="118" r="2.5" fill={accent} fillOpacity="0.6" />
      <circle cx="224" cy="142" r="1.8" fill={stroke} />
      <circle cx="196" cy="166" r="2.1" fill={accent} fillOpacity="0.5" />
      <circle cx="56" cy="176" r="2.2" fill={stroke} />
      <circle cx="70" cy="198" r="1.6" fill={accent} fillOpacity="0.55" />
    </svg>
  );
}

function SpiceBotanicalArcSvg({ stroke, accent, reduceMotion, className }) {
  return (
    <svg
      viewBox="0 0 420 260"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d="M28 214 C96 156, 184 114, 304 86 C342 78, 376 62, 398 38"
        stroke={stroke}
        strokeWidth="1.45"
        strokeLinecap="round"
        {...drawProps(reduceMotion, 0)}
      />
      <motion.path
        d="M156 142 C142 104, 158 66, 190 48 C206 82, 192 122, 156 142 Z"
        stroke={stroke}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...drawProps(reduceMotion, 0.12)}
      />
      <motion.path
        d="M236 106 C250 68, 286 42, 322 44 C312 80, 276 108, 236 106 Z"
        stroke={stroke}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...drawProps(reduceMotion, 0.18)}
      />
      <motion.path
        d="M204 124 C228 148, 266 164, 302 154 C284 124, 246 112, 204 124 Z"
        stroke={stroke}
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...drawProps(reduceMotion, 0.24)}
      />
      <motion.path
        d="M108 168 C94 198, 108 232, 144 242 C164 212, 148 176, 108 168 Z"
        stroke={stroke}
        strokeWidth="1.25"
        strokeDasharray="5 5"
        strokeLinecap="round"
        {...drawProps(reduceMotion, 0.28)}
      />
      <circle cx="348" cy="116" r="3" fill={accent} fillOpacity="0.65" />
      <circle cx="368" cy="138" r="2" fill={stroke} />
      <circle cx="332" cy="150" r="2.2" fill={accent} fillOpacity="0.55" />
      <circle cx="114" cy="108" r="2.4" fill={accent} fillOpacity="0.55" />
      <circle cx="88" cy="126" r="1.8" fill={stroke} />
    </svg>
  );
}

export function SectionBackdrop({ targetRef, variant = "hero" }) {
  const reduceMotion = useSafeReducedMotion();

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset:
      variant === "hero" ? ["start start", "end start"] : ["start end", "end start"],
  });
  const smooth = useSpring(scrollYProgress, SPRING.scroll);

  const driftUp = useTransform(smooth, [0, 1], [18, -28]);
  const driftDown = useTransform(smooth, [0, 1], [-16, 26]);
  const rotateCW = useTransform(smooth, [0, 1], [-4, 5]);
  const rotateCCW = useTransform(smooth, [0, 1], [4, -5]);

  const isForest = variant === "order";
  const stroke = isForest
    ? "var(--motif-stroke-forest)"
    : "var(--motif-stroke-canvas)";
  const accent = isForest
    ? "var(--motif-accent-forest)"
    : "var(--motif-accent-canvas)";

  const motionStyleA = reduceMotion ? undefined : { y: driftUp, rotate: rotateCW };
  const motionStyleB = reduceMotion
    ? undefined
    : { y: driftDown, rotate: rotateCCW };

  if (variant === "hero") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      >
        <motion.div
          style={motionStyleA}
          className="absolute -right-24 -top-12 w-[260px] opacity-30 sm:-right-16 sm:w-[320px] lg:-right-10 lg:top-2 lg:w-[360px]"
        >
          <CimoringCrispSvg
            stroke={stroke}
            accent={accent}
            reduceMotion={reduceMotion}
            className="h-auto w-full"
          />
        </motion.div>

        <motion.div
          style={motionStyleB}
          className="hidden md:block absolute -left-20 bottom-2 w-[220px] opacity-25 lg:-left-12 lg:bottom-4 lg:w-[260px]"
        >
          <ChiliSprigSvg
            stroke={stroke}
            accent={accent}
            reduceMotion={reduceMotion}
            className="h-auto w-full"
          />
        </motion.div>
      </div>
    );
  }

  if (variant === "order") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      >
        <motion.div
          style={motionStyleA}
          className="absolute -right-16 -top-6 w-[280px] opacity-20 sm:-right-10 sm:w-[360px] lg:right-4 lg:top-2 lg:w-[420px]"
        >
          <SpiceBotanicalArcSvg
            stroke={stroke}
            accent={accent}
            reduceMotion={reduceMotion}
            className="h-auto w-full"
          />
        </motion.div>

        <motion.div
          style={motionStyleB}
          className="hidden md:block absolute -bottom-24 -left-24 w-[280px] opacity-15 lg:-left-16 lg:w-[320px]"
        >
          <CimoringCrispSvg
            stroke={stroke}
            accent={accent}
            reduceMotion={reduceMotion}
            className="h-auto w-full"
          />
        </motion.div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <motion.div
        style={motionStyleA}
        className="hidden md:block absolute -left-20 bottom-4 w-[230px] opacity-25 lg:-left-10 lg:w-[270px]"
      >
        <ChiliSprigSvg
          stroke={stroke}
          accent={accent}
          reduceMotion={reduceMotion}
          className="h-auto w-full"
        />
      </motion.div>

      <motion.div
        style={motionStyleB}
        className="absolute -right-24 -top-10 w-[250px] opacity-25 sm:-right-16 sm:w-[300px] lg:-right-10 lg:top-0 lg:w-[340px]"
      >
        <CimoringCrispSvg
          stroke={stroke}
          accent={accent}
          reduceMotion={reduceMotion}
          className="h-auto w-full"
        />
      </motion.div>
    </div>
  );
}
