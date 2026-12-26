"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { toast } from "sonner";
import { sanitizeNextPath } from "@/lib/auth-redirect";
import { getPressProps, useSafeReducedMotion } from "@/lib/motion-tokens";
import { useAuth } from "./AuthProvider";

const ACCOUNT_BENEFITS = [
  {
    code: "01",
    title: "Checkout terisi otomatis",
    detail:
      "Nama, nomor WhatsApp, dan alamat pengiriman tersimpan di profil sehingga tidak perlu mengetik ulang saat belanja.",
  },
  {
    code: "02",
    title: "Riwayat & bukti packing sinkron",
    detail:
      "Semua pesanan, foto bukti bayar QRIS, dan foto packing 4 lapis langsung tersimpan di akun lintas HP maupun laptop.",
  },
  {
    code: "03",
    title: "Notifikasi status langsung aktif",
    detail:
      "Pantau perubahan status dari Belum Bayar, Verifikasi, Dikemas, hingga Dikirim langsung lewat lonceng notifikasi.",
  },
];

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
        await refreshAccountOrders(data.user, { notifyOnChange: false });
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
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <section className="rounded-2xl border border-subtle bg-sand p-6 sm:p-8 lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-forest">
            Akun Pembeli CimoFood
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-[-0.02em] text-ink text-balance">
            {isCheckoutRedirect
              ? "Masuk dulu sebelum melanjutkan ke checkout."
              : isCatalogRedirect
              ? "Masuk dulu untuk membuka keranjang & memesan."
              : isOrdersRedirect
              ? "Masuk untuk melihat semua pesananmu."
              : isRegister
              ? "Buat akun belanja dalam 30 detik."
              : "Masuk dan lanjutkan belanjamu."}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {isCheckoutRedirect
              ? "Keranjang dan halaman checkout hanya aktif setelah masuk akun agar data penerima terisi otomatis dan setiap pesanan tercatat rapi."
              : isCatalogRedirect
              ? "Akun diperlukan sebelum membuka keranjang, menambah produk, atau memesan. Setelah berhasil masuk, kamu langsung kembali ke halaman produk."
              : isOrdersRedirect
              ? "Setelah masuk, seluruh riwayat pesanan, foto packing 4 lapis, dan notifikasi status langsung sinkron di akunmu."
              : "Akun langsung aktif setelah daftar tanpa menunggu email konfirmasi, sehingga kamu bisa langsung menggunakan keranjang dan checkout QRIS atau COD."}
          </p>

          <ol className="mt-6 divide-y divide-subtle border-y border-subtle">
            {ACCOUNT_BENEFITS.map((item) => (
              <li key={item.code} className="flex items-baseline gap-3.5 py-3.5">
                <span className="w-6 shrink-0 text-xs font-semibold text-forest tabular-nums">
                  {item.code}
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    {item.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <Link
              href="/katalog"
              className="font-semibold text-ink underline-offset-4 hover:underline"
            >
              Kembali lihat Katalog
            </Link>
            <Link
              href="/admin/login"
              className="font-medium text-muted hover:text-ink underline-offset-4 hover:underline"
            >
              Pintu Pengelola / Admin
            </Link>
          </div>
        </section>

        <section className="rounded-2xl border border-subtle bg-surface p-6 sm:p-8 lg:col-span-7">
          <div
            role="tablist"
            aria-label="Pilih masuk atau daftar akun"
            className="grid grid-cols-2 rounded-full border border-subtle bg-canvas p-1"
          >
            <Link
              href={`/masuk${switchQuery}`}
              role="tab"
              aria-selected={!isRegister}
              className={`min-h-10 inline-flex items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors ${
                !isRegister
                  ? "bg-ink text-canvas"
                  : "text-muted hover:text-ink"
              }`}
            >
              Masuk
            </Link>
            <Link
              href={`/daftar${switchQuery}`}
              role="tab"
              aria-selected={isRegister}
              className={`min-h-10 inline-flex items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors ${
                isRegister
                  ? "bg-ink text-canvas"
                  : "text-muted hover:text-ink"
              }`}
            >
              Daftar Akun
            </Link>
          </div>

          <div className="mt-6">
            <h2 className="font-display text-2xl font-bold text-ink">
              {isRegister ? "Daftar Akun Pembeli" : "Masuk ke Akun Pembeli"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {isRegister
                ? "Isi data singkat di bawah agar langsung terisi otomatis saat checkout."
                : "Gunakan email dan kata sandi akun CimoFood yang sudah terdaftar."}
            </p>
          </div>

          {(isCheckoutRedirect || isCatalogRedirect) && (
            <div className="mt-4 rounded-xl border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-4 py-3 text-xs leading-relaxed text-[var(--tint-forest-ink)]">
              <strong>Login diperlukan untuk belanja:</strong> setelah berhasil{" "}
              {isRegister ? "daftar" : "masuk"}, kamu langsung diarahkan kembali
              ke {isCheckoutRedirect ? "halaman Checkout" : "halaman produk"}{" "}
              untuk membuka keranjang dan memesan.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-chili bg-canvas px-4 py-3 text-sm font-medium text-chili-hover"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {isRegister && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-sm font-semibold text-ink"
                >
                  Nama Lengkap *
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Iqbal Dwi"
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-control bg-canvas px-3.5 text-sm text-ink placeholder:text-muted"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-semibold text-ink"
              >
                Alamat Email *
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-control bg-canvas px-3.5 text-sm text-ink placeholder:text-muted"
              />
            </div>

            {isRegister && (
              <div>
                <label
                  htmlFor="auth-whatsapp"
                  className="block text-sm font-semibold text-ink"
                >
                  Nomor HP / WhatsApp *
                </label>
                <input
                  id="auth-whatsapp"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-control bg-canvas px-3.5 text-sm text-ink placeholder:text-muted"
                />
                <p className="mt-1 text-xs text-muted">
                  Dipakai kurir COD Purwokerto atau koordinasi pengiriman luar
                  kota.
                </p>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-semibold text-ink"
                >
                  Kata Sandi *
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-xs font-semibold text-forest hover:underline"
                >
                  {showPassword ? "Sembunyikan" : "Tampilkan"}
                </button>
              </div>
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={isRegister ? 6 : 1}
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  isRegister ? "Minimal 6 karakter" : "Masukkan kata sandi"
                }
                className="mt-1.5 min-h-11 w-full rounded-lg border border-control bg-canvas px-3.5 text-sm text-ink placeholder:text-muted"
              />
            </div>

            {isRegister && (
              <div>
                <label
                  htmlFor="auth-address"
                  className="block text-sm font-semibold text-ink"
                >
                  Alamat / Titik COD Default{" "}
                  <span className="font-normal text-muted">(opsional)</span>
                </label>
                <textarea
                  id="auth-address"
                  rows={2}
                  value={defaultAddress}
                  onChange={(e) => setDefaultAddress(e.target.value)}
                  placeholder="Contoh: Kost dekat Kampus UMP Purwokerto, atau alamat rumah lengkap"
                  className="mt-1.5 w-full rounded-lg border border-control bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted"
                />
              </div>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              {...pressProps}
              className="mt-2 min-h-11 w-full rounded-full bg-chili px-6 py-3 text-sm font-semibold text-white hover:bg-chili-hover transition-colors disabled:opacity-60"
            >
              {loading
                ? isRegister
                  ? "Mendaftarkan akun..."
                  : "Memeriksa akun..."
                : isRegister
                ? isCheckoutRedirect
                  ? "Buat Akun & Lanjut ke Checkout"
                  : isCatalogRedirect
                  ? "Buat Akun & Lanjut Belanja"
                  : "Buat Akun Pembeli"
                : isCheckoutRedirect
                ? "Masuk & Lanjut ke Checkout"
                : isCatalogRedirect
                ? "Masuk & Lanjut Belanja"
                : "Masuk ke Akun"}
            </motion.button>
          </form>

          <p className="mt-5 text-center text-xs text-muted">
            {isRegister ? (
              <>
                Sudah punya akun CimoFood?{" "}
                <Link
                  href={`/masuk${switchQuery}`}
                  className="font-semibold text-forest hover:underline"
                >
                  Masuk di sini
                </Link>
              </>
            ) : (
              <>
                Belum punya akun?{" "}
                <Link
                  href={`/daftar${switchQuery}`}
                  className="font-semibold text-forest hover:underline"
                >
                  Daftar gratis sekarang
                </Link>
              </>
            )}
          </p>
        </section>
      </div>
    </div>
  );
}
