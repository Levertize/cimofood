"use client";

import { motion } from "motion/react";
import { EASE, useSafeReducedMotion } from "@/lib/motion-tokens";

function drawOnce(reduceMotion, delay = 0) {
  if (reduceMotion) return {};
  return {
    initial: { pathLength: 0, opacity: 0 },
    animate: { pathLength: 1, opacity: 1 },
    transition: { duration: 0.85, delay, ease: EASE.out },
  };
}

export function CatalogCornerMotif() {
  const reduceMotion = useSafeReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -right-24 -top-12 w-[240px] opacity-20 select-none sm:-right-14 sm:-top-10 sm:w-[320px] sm:opacity-30 lg:-right-8 lg:w-[360px]"
    >
      <svg
        viewBox="0 0 340 300"
        fill="none"
        className="h-auto w-full"
        focusable="false"
      >
        <motion.path
          d="M72 138 C60 84, 114 40, 176 44 C238 48, 282 90, 274 150 C266 210, 214 252, 148 244 C96 238, 82 184, 72 138 Z"
          stroke="var(--motif-stroke-canvas)"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
          {...drawOnce(reduceMotion, 0)}
        />
        <motion.path
          d="M98 140 C92 100, 132 68, 178 72 C222 76, 250 106, 244 148 C238 190, 200 220, 154 214 C118 210, 104 174, 98 140 Z"
          stroke="var(--motif-stroke-canvas)"
          strokeWidth="1.1"
          strokeDasharray="6 6"
          strokeLinecap="round"
          {...drawOnce(reduceMotion, 0.14)}
        />
        <motion.path
          d="M214 206 C240 198, 276 206, 290 232 C302 252, 286 278, 254 276 C224 274, 202 246, 214 206 Z"
          stroke="var(--motif-stroke-canvas)"
          strokeWidth="1.25"
          strokeLinecap="round"
          {...drawOnce(reduceMotion, 0.22)}
        />
        <motion.path
          d="M128 128 C146 112, 174 110, 194 122 M136 168 C156 180, 186 178, 206 162"
          stroke="var(--motif-stroke-canvas)"
          strokeWidth="1.1"
          strokeLinecap="round"
          {...drawOnce(reduceMotion, 0.28)}
        />
        <circle
          cx="156"
          cy="142"
          r="2.4"
          fill="var(--motif-accent-canvas)"
          fillOpacity="0.6"
        />
        <circle
          cx="188"
          cy="152"
          r="2"
          fill="var(--motif-accent-canvas)"
          fillOpacity="0.5"
        />
        <circle
          cx="254"
          cy="242"
          r="2.1"
          fill="var(--motif-accent-canvas)"
          fillOpacity="0.55"
        />
      </svg>
    </div>
  );
}

export function EmptyCatalogIllustration() {
  const reduceMotion = useSafeReducedMotion();

  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      className="mx-auto h-24 w-30"
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d="M26 24 H76 L80 80 C80 84 77 87 73 87 H29 C25 87 22 84 22 80 L26 24 Z"
        stroke="var(--border-control)"
        strokeWidth="1.6"
        strokeLinejoin="round"
        {...drawOnce(reduceMotion, 0)}
      />
      <motion.path
        d="M24 24 L27 14 H75 L78 24"
        stroke="var(--border-control)"
        strokeWidth="1.6"
        strokeLinejoin="round"
        {...drawOnce(reduceMotion, 0.1)}
      />
      <motion.path
        d="M34 33 H68"
        stroke="var(--border-control)"
        strokeWidth="1.3"
        strokeDasharray="4 4"
        strokeLinecap="round"
        {...drawOnce(reduceMotion, 0.18)}
      />
      <motion.circle
        cx="78"
        cy="60"
        r="16"
        fill="var(--bg-surface)"
        stroke="var(--sop-green)"
        strokeWidth="1.8"
        {...drawOnce(reduceMotion, 0.22)}
      />
      <motion.path
        d="M90 72 L102 84"
        stroke="var(--sop-green)"
        strokeWidth="2.2"
        strokeLinecap="round"
        {...drawOnce(reduceMotion, 0.34)}
      />
      <motion.path
        d="M73 60 H83"
        stroke="var(--accent-chili-text)"
        strokeWidth="1.8"
        strokeLinecap="round"
        {...drawOnce(reduceMotion, 0.4)}
      />
    </svg>
  );
}

export function HampersMiniIcon({ className = "h-4 w-4 shrink-0" }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="3"
        y="7.5"
        width="14"
        height="9.5"
        rx="2"
        stroke="var(--sop-green)"
        strokeWidth="1.6"
      />
      <path
        d="M2.5 7.5 H17.5 V5.5 C17.5 4.95 17.05 4.5 16.5 4.5 H3.5 C2.95 4.5 2.5 4.95 2.5 5.5 V7.5 Z"
        stroke="var(--sop-green)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M10 4.5 V17"
        stroke="var(--accent-chili-text)"
        strokeWidth="1.5"
      />
      <path
        d="M10 4.5 C8.5 2.4 6 2.5 6.4 4.2 C6.7 4.7 8.4 4.7 10 4.5 Z M10 4.5 C11.5 2.4 14 2.5 13.6 4.2 C13.3 4.7 11.6 4.7 10 4.5 Z"
        stroke="var(--accent-chili-text)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
