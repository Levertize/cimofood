"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
} from "motion/react";
import {
  SPRING,
  TRANSITION,
  useCanHover,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function DigitColumn({ digit, reduceMotion }) {
  if (reduceMotion) {
    return <span className="inline-block leading-[1.15]">{digit}</span>;
  }

  return (
    <span className="relative inline-block h-[1.15em] overflow-hidden align-bottom leading-[1.15]">
      <motion.span
        className="block leading-[1.15]"
        initial={false}
        animate={{ y: `${-digit * 10}%` }}
        transition={SPRING.number}
      >
        {DIGITS.map((n) => (
          <span
            key={n}
            className="block h-[1.15em] text-center leading-[1.15]"
          >
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function SlidingRupiah({ amount, className = "" }) {
  const reduceMotion = useSafeReducedMotion();
  const safeValue = Math.max(0, Math.round(Number(amount) || 0));
  const formatted = new Intl.NumberFormat("id-ID").format(safeValue);
  const chars = formatted.split("");

  return (
    <span
      className={`inline-flex items-center leading-[1.15] tabular-nums ${className}`}
    >
      <span className="sr-only">Rp{formatted}</span>
      <span
        aria-hidden="true"
        className="inline-flex items-center leading-[1.15]"
      >
        <span className="leading-[1.15]">Rp</span>
        {chars.map((char, idx) => {
          const fromRight = chars.length - 1 - idx;
          if (char >= "0" && char <= "9") {
            return (
              <DigitColumn
                key={`d-${fromRight}`}
                digit={Number(char)}
                reduceMotion={reduceMotion}
              />
            );
          }
          return (
            <span
              key={`sep-${fromRight}`}
              className="inline-block leading-[1.15]"
            >
              {char}
            </span>
          );
        })}
      </span>
    </span>
  );
}

export function ScrollProgressBar({ progress, className = "" }) {
  return (
    <div
      className={`h-1 w-full overflow-hidden rounded-full bg-subtle ${className}`}
      aria-hidden="true"
    >
      <motion.div
        className="h-full w-full origin-left bg-chili"
        style={{ scaleX: progress }}
      />
    </div>
  );
}

export function FactTicker({ items = [], speedPxPerSec = 42 }) {
  const sectionRef = useRef(null);
  const copyRef = useRef(null);
  const x = useMotionValue(0);
  const copyWidthRef = useRef(0);

  const reduceMotion = useSafeReducedMotion();
  const canHover = useCanHover();
  const isInView = useInView(sectionRef, { margin: "80px 0px" });

  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    function handleVisibility() {
      setTabHidden(document.visibilityState === "hidden");
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    const el = copyRef.current;
    if (!el || reduceMotion) return;

    function measure() {
      copyWidthRef.current = el.scrollWidth;
    }

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [items, reduceMotion]);

  const shouldRun =
    !reduceMotion && !userPaused && !hovered && !focused && !tabHidden && isInView;

  useAnimationFrame((_, delta) => {
    if (!shouldRun) return;
    const width = copyWidthRef.current;
    if (!width) return;

    const step = (speedPxPerSec * Math.min(delta, 50)) / 1000;
    let next = x.get() - step;
    if (next <= -width) {
      next += width;
    }
    x.set(next);
  });

  if (reduceMotion) {
    return (
      <section
        ref={sectionRef}
        aria-label="Fakta produk Cimoring"
        className="border-y border-subtle bg-surface py-3"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 sm:px-6">
          {items.map((fact) => (
            <span
              key={fact}
              className="inline-flex items-center gap-2.5 text-sm font-semibold text-ink"
            >
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-chili"
                aria-hidden="true"
              />
              <span>{fact}</span>
            </span>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      aria-label="Fakta produk Cimoring"
      onMouseEnter={canHover ? () => setHovered(true) : undefined}
      onMouseLeave={canHover ? () => setHovered(false) : undefined}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setFocused(false);
        }
      }}
      className="border-y border-subtle bg-surface"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 sm:px-6">
        <div className="relative min-w-0 flex-1 overflow-hidden py-1.5 [mask-image:linear-gradient(to_right,transparent,black_3%,black_97%,transparent)]">
          <motion.div className="flex w-max items-center" style={{ x }}>
            <div ref={copyRef} className="flex shrink-0 items-center gap-7 pr-7">
              {items.map((fact) => (
                <span
                  key={fact}
                  className="inline-flex items-center gap-3 whitespace-nowrap text-sm font-semibold text-ink"
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-chili"
                    aria-hidden="true"
                  />
                  <span>{fact}</span>
                </span>
              ))}
            </div>
            <div aria-hidden="true" className="flex shrink-0 items-center gap-7 pr-7">
              {items.map((fact) => (
                <span
                  key={`dup-${fact}`}
                  className="inline-flex items-center gap-3 whitespace-nowrap text-sm font-semibold text-ink"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-chili" />
                  <span>{fact}</span>
                </span>
              ))}
            </div>
          </motion.div>
        </div>

        <motion.button
          type="button"
          onClick={() => setUserPaused((prev) => !prev)}
          aria-pressed={userPaused}
          aria-label={
            userPaused ? "Putar pita fakta produk" : "Jeda pita fakta produk"
          }
          whileTap={{ scale: 0.97 }}
          transition={SPRING.press}
          className="min-h-11 shrink-0 inline-flex items-center gap-1.5 rounded-md border border-control bg-canvas px-3 text-xs font-semibold text-ink hover:bg-sand transition-colors"
        >
          {userPaused ? (
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M2.5 1.8L10 6L2.5 10.2V1.8Z" />
            </svg>
          ) : (
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="currentColor"
              aria-hidden="true"
            >
              <rect x="2.2" y="1.8" width="2.6" height="8.4" rx="0.6" />
              <rect x="7.2" y="1.8" width="2.6" height="8.4" rx="0.6" />
            </svg>
          )}
          <span>{userPaused ? "Putar" : "Jeda"}</span>
        </motion.button>
      </div>
    </section>
  );
}

export function SectionReveal({ children, className = "", delay = 0 }) {
  const reduceMotion = useSafeReducedMotion();
  const [revealedByFocus, setRevealedByFocus] = useState(false);

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      animate={revealedByFocus ? { opacity: 1, y: 0 } : undefined}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ ...TRANSITION.reveal, delay: revealedByFocus ? 0 : delay }}
      onFocusCapture={() => setRevealedByFocus(true)}
    >
      {children}
    </motion.div>
  );
}
