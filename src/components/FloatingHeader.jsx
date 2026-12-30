"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Menu, MessageCircle, Moon, Sun, X } from "lucide-react";
import { useLenis } from "lenis/react";
import { BRAND } from "@/data/cimoring";

const THEME_KEY = "cimofood-theme";
const THEME_EVENT = "cimofood-theme-change";

function subscribeTheme(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getThemeSnapshot() {
  return window.localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
}

function getServerThemeSnapshot() {
  return "light";
}

const NAV_ITEMS = [
  { label: "Cerita", href: "#cerita" },
  { label: "6 Rasa", href: "#varian" },
  { label: "Putar Rasa", href: "#putar" },
  { label: "Cara Pesan", href: "#cara-pesan" },
];

export default function FloatingHeader() {
  const lenis = useLenis();
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    window.localStorage.setItem(THEME_KEY, next);
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  const handleJump = (e, selector) => {
    e.preventDefault();
    setMenuOpen(false);
    if (selector === "#top") {
      if (lenis) {
        lenis.scrollTo(0, { duration: 1.1 });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    const target = document.querySelector(selector);
    if (!target) return;
    if (lenis) {
      lenis.scrollTo(target, { offset: -76, duration: 1.15 });
    } else {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 border-b-[3px] border-[#1c1710] backdrop-blur-md transition-colors"
      style={{ backgroundColor: "var(--header-bg)" }}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          onClick={(e) => handleJump(e, "#top")}
          className="inline-flex items-center gap-2.5 focus-visible:outline-[#ffe14d]"
        >
          <span className="font-display inline-flex items-center border-[3px] border-[#1c1710] bg-[#ffe14d] px-2.5 py-1 text-sm font-black tracking-tight text-[#1c1710] shadow-[3px_3px_0_#1c1710] sm:text-base">
            {BRAND.name.toUpperCase()}
          </span>
          <span className="hidden text-xs font-bold tracking-wide text-[#dbe4ff] md:inline">
            {BRAND.city} • Sejak {BRAND.since}
          </span>
        </a>

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleJump(e, item.href)}
              className="font-display rounded-md px-3.5 py-2 text-xs font-bold tracking-wide text-white transition-colors hover:bg-[#ffe14d] hover:text-[#1c1710]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "light"
                ? "Aktifkan mode gelap"
                : "Aktifkan mode terang"
            }
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border-[3px] border-[#1c1710] bg-[#fffdf5] text-[#1c1710] shadow-[3px_3px_0_#1c1710] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" strokeWidth={2.5} />
            ) : (
              <Sun className="h-4 w-4" strokeWidth={2.5} />
            )}
          </button>

          <a
            href="#kontak"
            onClick={(e) => handleJump(e, "#kontak")}
            className="btn-pop btn-pop-yellow hidden h-11 rounded-lg px-4 text-xs sm:inline-flex"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={2.5} />
            <span>Tanya Stok WA</span>
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            aria-expanded={menuOpen}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border-[3px] border-[#1c1710] bg-[#ffe14d] text-[#1c1710] shadow-[3px_3px_0_#1c1710] lg:hidden"
          >
            {menuOpen ? (
              <X className="h-5 w-5" strokeWidth={2.6} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={2.6} />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t-[3px] border-[#1c1710] bg-[#ffe14d] px-4 py-4 text-[#1c1710] lg:hidden">
          <nav
            aria-label="Navigasi mobile"
            className="mx-auto flex max-w-7xl flex-col gap-2"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleJump(e, item.href)}
                className="font-display flex min-h-11 items-center justify-between rounded-lg border-[3px] border-[#1c1710] bg-[#fffdf5] px-4 py-2.5 text-sm font-black text-[#1c1710] shadow-[4px_4px_0_#1c1710]"
              >
                <span>{item.label}</span>
                <span aria-hidden="true">→</span>
              </a>
            ))}
            <a
              href="#kontak"
              onClick={(e) => handleJump(e, "#kontak")}
              className="btn-pop btn-pop-orange mt-1 min-h-12 w-full rounded-lg px-4 py-3 text-sm"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={2.6} />
              <span>Tanya Stok & Buat Draft WA</span>
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
