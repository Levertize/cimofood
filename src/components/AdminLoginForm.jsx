"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

export function AdminLoginForm({ isPreviewMode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal masuk.");
      }
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-center bg-canvas px-4 py-12 text-ink">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md space-y-6 rounded-2xl border border-subtle bg-surface p-7 sm:p-9">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted">
            CimoFood · Portal Pengelola
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink">
            Masuk Dasbor Admin
          </h1>
          <p className="text-sm text-muted">
            Kelola antrean pesanan, stok produk, dan rekap penjualan.
          </p>
        </div>

        {isPreviewMode && (
          <div className="rounded-xl border border-amber-bg/40 bg-sand p-3.5 text-xs leading-relaxed text-ink">
            <strong>Mode Preview Lokal:</strong> Supabase belum tersambung di{" "}
            <code>.env.local</code>. Klik tombol di bawah untuk menguji dasbor
            dengan penyimpanan sementara.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-chili/50 bg-[var(--tint-chili-soft)] px-3.5 py-2.5 text-xs font-medium text-chili-hover"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isPreviewMode && (
            <>
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-medium text-muted"
                >
                  Email Admin
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@email.com"
                  className="mt-1.5 min-h-11 w-full rounded-md border border-subtle bg-canvas px-3.5 text-sm text-ink placeholder:text-muted/75 focus:border-ink focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-muted"
                >
                  Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="min-h-11 w-full rounded-md border border-subtle bg-canvas pl-3.5 pr-24 text-sm text-ink placeholder:text-muted/75 focus:border-ink focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-forest hover:underline"
                  >
                    {showPassword ? "Sembunyikan" : "Tampilkan"}
                  </button>
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 min-h-11 w-full rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {loading
              ? "Memproses..."
              : isPreviewMode
              ? "Masuk Mode Preview Admin"
              : "Masuk Dasbor"}
          </button>
        </form>

        <div className="border-t border-subtle pt-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              className="h-3.5 w-3.5"
            >
              <path
                d="M10 3.5L5.5 8L10 12.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
