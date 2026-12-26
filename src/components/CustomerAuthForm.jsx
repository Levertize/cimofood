"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { toast } from "sonner";
import { sanitizeNextPath } from "@/lib/auth-redirect";
import { getPressProps, useSafeReducedMotion } from "@/lib/motion-tokens";
import { seedDefaultWelcomeNotifications } from "@/lib/recent-orders";
import { useAuth } from "./AuthProvider";

export function CustomerAuthForm({ initialMode = "login", nextPath = "/" }) {
  const router = useRouter();
  const { setUser, refreshAccountOrders } = useAuth();
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);

  const isRegister = initialMode === "register";
  const safeNext = sanitizeNextPath(nextPath, "/");
  const isCheckoutRedirect = safeNext.startsWith("/checkout");
  const isCatalogRedirect =
    safeNext.startsWith("/katalog") || safeNext.startsWith("/#varian");
  const isOrdersRedirect = safeNext.startsWith("/cek-pesanan");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [defaultAddress, setDefaultAddress] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const switchQuery =
    safeNext && safeNext !== "/" ? `?next=${encodeURIComponent(safeNext)}` : "";

  const redirectNotice = isCheckoutRedirect
    ? `${isRegister ? "Daftar" : "Masuk"} dulu untuk melanjutkan ke checkout.`
    : isCatalogRedirect
    ? `${isRegister ? "Daftar" : "Masuk"} dulu untuk membuka keranjang.`
    : isOrdersRedirect
    ? `${isRegister ? "Daftar" : "Masuk"} dulu untuk melihat pesananmu.`
    : "";

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? { fullName, email, whatsapp, defaultAddress, password }
        : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            (isRegister ? "Gagal membuat akun baru." : "Gagal masuk ke akun.")
        );
      }

      if (data.user) {
        setUser(data.user);
        if (isRegister) {
          seedDefaultWelcomeNotifications(data.user, { force: true });
          await refreshAccountOrders(data.user, { notifyOnChange: false });
        } else {
          await refreshAccountOrders(data.user, {
            notifyOnChange: true,
            showToast: true,
          });
        }
      }

      toast.success(
        isRegister ? "Akun CimoFood berhasil dibuat!" : "Berhasil masuk!",
        {
          description: isCheckoutRedirect
            ? "Melanjutkan ke halaman Checkout."
            : isCatalogRedirect
            ? "Sekarang kamu bisa membuka keranjang dan mulai memilih produk."
            : `Selamat datang${
                data.user?.fullName ? `, ${data.user.fullName}` : ""
              }.`,
        }
      );

      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid overflow-hidden rounded-2xl border border-subtle bg-surface md:min-h-[560px] md:grid-cols-12">
        <div className="relative hidden md:col-span-6 md:block">
          <img
            src="/images/hero-cimoring.jpg"
            alt="UMKM Cimoring Purwokerto sejak 2017"
            width="800"
            height="600"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#121110]/80 via-[#121110]/25 to-transparent px-8 pb-7 pt-20">
            <span className="text-xs font-medium tracking-wide text-[#FAF8F4]">
              UMKM Cimoring · Purwokerto sejak 2017
            </span>
          </div>
        </div>

        <section className="flex items-center justify-center bg-surface p-6 sm:p-10 md:col-span-6 lg:p-12">
          <div className="w-full max-w-sm space-y-6">
            <div
              role="tablist"
              aria-label="Pilih mode akun"
              className="flex items-center gap-6 border-b border-subtle"
            >
              <Link
                href={`/masuk${switchQuery}`}
                role="tab"
                aria-selected={!isRegister}
                className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition-colors ${
                  !isRegister
                    ? "border-ink text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                Masuk
              </Link>
              <Link
                href={`/daftar${switchQuery}`}
                role="tab"
                aria-selected={isRegister}
                className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition-colors ${
                  isRegister
                    ? "border-ink text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                Daftar
              </Link>
            </div>

            <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink">
              {isRegister ? "Buat Akun Baru" : "Masuk ke CimoFood"}
            </h1>

            {redirectNotice && (
              <p className="rounded-lg border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--tint-forest-ink)]">
                {redirectNotice}
              </p>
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
              {isRegister && (
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-xs font-medium text-muted"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama lengkap"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-control/55 bg-canvas px-3.5 text-sm text-ink placeholder:text-muted/75 focus:border-ink focus:outline-none transition-colors"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-muted"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-control/55 bg-canvas px-3.5 text-sm text-ink placeholder:text-muted/75 focus:border-ink focus:outline-none transition-colors"
                />
              </div>

              {isRegister && (
                <div>
                  <label
                    htmlFor="auth-whatsapp"
                    className="block text-xs font-medium text-muted"
                  >
                    No. HP / WhatsApp
                  </label>
                  <input
                    id="auth-whatsapp"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-control/55 bg-canvas px-3.5 text-sm text-ink tabular-nums placeholder:text-muted/75 focus:border-ink focus:outline-none transition-colors"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-muted"
                >
                  Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={isRegister ? 6 : 1}
                    autoComplete={
                      isRegister ? "new-password" : "current-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      isRegister ? "Minimal 6 karakter" : "Masukkan kata sandi"
                    }
                    className="min-h-11 w-full rounded-lg border border-control/55 bg-canvas pl-3.5 pr-24 text-sm text-ink placeholder:text-muted/75 focus:border-ink focus:outline-none transition-colors"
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

              {isRegister && (
                <div>
                  <label
                    htmlFor="auth-address"
                    className="block text-xs font-medium text-muted"
                  >
                    Alamat / Titik COD{" "}
                    <span className="font-normal opacity-75">(opsional)</span>
                  </label>
                  <textarea
                    id="auth-address"
                    rows={2}
                    value={defaultAddress}
                    onChange={(e) => setDefaultAddress(e.target.value)}
                    placeholder="Alamat lengkap atau titik temu COD"
                    className="mt-1.5 w-full rounded-lg border border-control/55 bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/75 focus:border-ink focus:outline-none transition-colors"
                  />
                </div>
              )}

              <motion.button
                type="submit"
                disabled={loading}
                {...pressProps}
                className="mt-2 min-h-11 w-full rounded-full bg-chili px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-chili-hover disabled:opacity-60"
              >
                {loading
                  ? isRegister
                    ? "Mendaftar..."
                    : "Memproses..."
                  : isRegister
                  ? "Daftar Akun"
                  : "Masuk"}
              </motion.button>
            </form>

            <div className="pt-1">
              <Link
                href="/katalog"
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
                Kembali ke Katalog
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
