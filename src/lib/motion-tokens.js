"use client";

import { useSyncExternalStore } from "react";

export const EASE = {
  out: [0.23, 1, 0.32, 1],
  soft: [0.215, 0.61, 0.355, 1],
  inOut: [0.77, 0, 0.175, 1],
  enter: [0.25, 0.1, 0.35, 1],
  leave: [0, 0, 0.58, 1],
  draw: [0, 0, 0.58, 1],
};

export const SPRING = {
  press: { type: "spring", stiffness: 550, damping: 30, restSpeed: 10 },
  selection: { type: "spring", stiffness: 300, damping: 30 },
  highlight: { type: "spring", stiffness: 500, damping: 40 },
  entrance: { type: "spring", stiffness: 200, damping: 22 },
  pop: { type: "spring", stiffness: 400, damping: 29 },
  number: { type: "spring", stiffness: 180, damping: 26, mass: 0.75 },
  scroll: { stiffness: 170, damping: 30, mass: 0.42, restDelta: 0.001 },
  stage: { stiffness: 140, damping: 24, mass: 0.5 },
};

export const TRANSITION = {
  reveal: { duration: 0.38, ease: EASE.out },
  panelOut: { duration: 0.16, ease: EASE.leave },
  panelIn: { duration: 0.28, ease: EASE.enter },
  swap: { duration: 0.18, ease: EASE.out },
  draw: { duration: 0.45, ease: EASE.draw },
  instant: { duration: 0 },
};

export const BLUR = {
  icon: "blur(2px)",
  surface: "blur(4px)",
  panel: "blur(5px)",
};

export const SCALE = {
  press: 0.97,
  choice: 0.985,
};

function createMediaQueryHook(query) {
  function subscribe(callback) {
    if (typeof window === "undefined") return () => {};
    const mql = window.matchMedia(query);
    mql.addEventListener("change", callback);
    return () => mql.removeEventListener("change", callback);
  }

  function getSnapshot() {
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  }

  // Matches SSR markup to avoid hydration mismatches before client mount.
  function getServerSnapshot() {
    return false;
  }

  return function useMediaMatch() {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  };
}

export const useSafeReducedMotion = createMediaQueryHook(
  "(prefers-reduced-motion: reduce)"
);

export const useIsDesktopLg = createMediaQueryHook("(min-width: 1024px)");

export const useCanHover = createMediaQueryHook(
  "(hover: hover) and (pointer: fine)"
);

export function getPressProps(reduceMotion, disabled = false) {
  if (reduceMotion || disabled) return {};
  return {
    whileTap: { scale: SCALE.press },
    transition: SPRING.press,
  };
}
