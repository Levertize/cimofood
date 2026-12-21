"use client";

import { useSyncExternalStore } from "react";
import { Toaster } from "sonner";
import "sonner/dist/styles.css";

const THEME_EVENT = "cimofood-theme-change";
const STORAGE_KEY = "cimofood_theme";

function subscribeTheme(callback) {
  if (typeof window === "undefined") return () => {};
  function onStorage(e) {
    if (!e.key || e.key === STORAGE_KEY) callback();
  }
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getThemeSnapshot() {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getThemeServerSnapshot() {
  return "light";
}

export function AppToaster() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

  return (
    <Toaster
      theme={theme}
      position="bottom-right"
      closeButton
      gap={10}
      offset={20}
      mobileOffset={16}
      toastOptions={{
        duration: 3200,
        style: {
          background: "var(--bg-surface)",
          color: "var(--ink-primary)",
          border: "1px solid var(--border-subtle)",
          borderRadius: "14px",
          boxShadow: "0 14px 32px rgba(23, 22, 20, 0.14)",
          fontFamily: "var(--font-jakarta), system-ui, sans-serif",
        },
        actionButtonStyle: {
          backgroundColor: "var(--accent-chili)",
          color: "#ffffff",
          borderRadius: "9999px",
          fontWeight: 600,
          padding: "0 12px",
          height: "30px",
        },
        cancelButtonStyle: {
          backgroundColor: "var(--bg-sand)",
          color: "var(--ink-primary)",
          borderRadius: "9999px",
          fontWeight: 600,
        },
      }}
    />
  );
}
