"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ORDER_STATUS_META } from "@/lib/constants";
import { formatRupiah } from "@/lib/pricing";
import { getPressProps, useSafeReducedMotion } from "@/lib/motion-tokens";
import { pushAccountNotification } from "@/lib/recent-orders";
import { useAuth } from "./AuthProvider";

function getInitials(name, email) {
  const base = String(name || email || "CF").trim();
  const parts = base.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return base.slice(0, 2).toUpperCase();
}

export function AccountView({ initialUser, initialOrders = [] }) {
  const router = useRouter();
  const { setUser, logout } = useAuth();
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);

  const [fullName, setFullName] = useState(initialUser?.fullName || "");
  const [whatsapp, setWhatsapp] = useState(initialUser?.whatsapp || "");
  const [defaultAddress, setDefaultAddress] = useState(
    initialUser?.defaultAddress || ""
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErr, setProfileErr] = useState("");
  const [profileMsg, setProfileMsg] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);
  const [passErr, setPassErr] = useState("");
  const [passMsg, setPassMsg] = useState("");

  const activeOrderCount = initialOrders.filter(
    (o) => !["selesai", "dibatalkan"].includes(o.status)
  ).length;
  const recentOrders = initialOrders.slice(0, 3);

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (savingProfile) return;
    setProfileErr("");
    setProfileMsg("");
    setSavingProfile(true);

    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, whatsapp, defaultAddress }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan profil.");
      }
      if (data.user) {
        setUser(data.user);
      }
      const targetUserId = data.user?.id || initialUser?.id;
      if (targetUserId) {
        pushAccountNotification({
          userId: targetUserId,
          type: "account",
          title: "Profil & alamat default tersimpan",
          message:
            "Data penerima akan otomatis terisi pada checkout CimoFood berikutnya.",
          href: "/akun",
        });
      }
      setProfileMsg(
        "Profil tersimpan. Data ini akan terisi otomatis pada checkout berikutnya."
      );
      toast.success("Profil berhasil diperbarui");
      router.refresh();
    } catch (err) {
      setProfileErr(err.message);
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (savingPass) return;
    setPassErr("");
    setPassMsg("");

    if (newPassword.length < 6) {
      setPassErr("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassErr("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    setSavingPass(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memperbarui kata sandi.");
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPassMsg("Kata sandi akun berhasil diperbarui.");
      toast.success("Kata sandi berhasil diperbarui");
    } catch (err) {
      setPassErr(err.message);
      toast.error(err.message);
    } finally {
      setSavingPass(false);
    }
  }

  async function handleLogout() {
    await logout();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <section className="rounded-2xl border border-subtle bg-sand p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-forest font-display text-xl font-semibold text-white">
              {getInitials(fullName || initialUser?.fullName, initialUser?.email)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-3xl">
                  {fullName || initialUser?.fullName || "Akun Pembeli"}
                </h1>
                <span className="rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--tint-forest-ink)]">
                  {initialUser?.isAdmin ? "Admin & Pembeli" : "Pembeli Terdaftar"}
                </span>
              </div>
              <p className="mt-0.5 truncate text-sm text-muted">
                {initialUser?.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {initialUser?.isAdmin && (
              <Link
                href="/admin"
                className="min-h-10 inline-flex items-center rounded-full bg-ink px-4 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 sm:text-sm"
              >
                Dasbor Admin
              </Link>
            )}
            <Link
              href="/cek-pesanan"
              className="min-h-10 inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:bg-canvas sm:text-sm"
            >
              <span>Pesanan Saya</span>
              {activeOrderCount > 0 && (
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-forest px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                  {activeOrderCount}
                </span>
              )}
            </Link>
            <motion.button
              type="button"
              onClick={handleLogout}
              {...pressProps}
              className="min-h-10 inline-flex items-center rounded-full px-3 text-xs font-semibold text-chili-hover transition-colors hover:bg-surface sm:text-sm"
            >
              Keluar
            </motion.button>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-subtle pt-5 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted">Total Pesanan</dt>
            <dd className="mt-1 font-display text-2xl font-semibold text-ink tabular-nums">
              {initialOrders.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Sedang Berjalan</dt>
            <dd className="mt-1 font-display text-2xl font-semibold text-forest tabular-nums">
              {activeOrderCount}
            </dd>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <dt className="text-xs text-muted">Nomor WhatsApp Utama</dt>
            <dd className="mt-1 text-sm font-semibold text-ink tabular-nums">
              {whatsapp || "Belum diisi"}
            </dd>
          </div>
        </dl>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-subtle bg-surface p-6 sm:p-7 lg:col-span-7">
          <h2 className="font-display text-xl font-semibold text-ink">
            Profil &amp; Alamat Pengiriman Default
          </h2>
          <p className="mt-1 text-sm text-muted">
            Data ini terisi otomatis saat checkout dan tetap bisa diubah per
            pesanan.
          </p>

          {profileErr && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-chili/50 bg-[var(--tint-chili-soft)] px-4 py-3 text-sm font-medium text-chili-hover"
            >
              {profileErr}
            </div>
          )}
          {profileMsg && (
            <div className="mt-4 rounded-xl border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-4 py-3 text-sm font-medium text-[var(--tint-forest-ink)]">
              {profileMsg}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="profile-email"
                className="block text-xs font-medium text-muted"
              >
                Email Akun
              </label>
              <input
                id="profile-email"
                type="email"
                disabled
                value={initialUser?.email || ""}
                className="mt-1.5 min-h-11 w-full cursor-not-allowed rounded-lg border border-subtle bg-sand px-3.5 text-sm text-muted"
              />
            </div>

            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-medium text-muted"
              >
                Nama Lengkap *
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nama penerima utama"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-control/55 bg-canvas px-3.5 text-sm text-ink placeholder:text-muted/75 focus:border-ink focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="profile-wa"
                className="block text-xs font-medium text-muted"
              >
                Nomor HP / WhatsApp *
              </label>
              <input
                id="profile-wa"
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-control/55 bg-canvas px-3.5 text-sm text-ink tabular-nums placeholder:text-muted/75 focus:border-ink focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="profile-address"
                className="block text-xs font-medium text-muted"
              >
                Alamat Lengkap / Titik COD Default
              </label>
              <textarea
                id="profile-address"
                rows={3}
                value={defaultAddress}
                onChange={(e) => setDefaultAddress(e.target.value)}
                placeholder="Tulis alamat lengkap pengiriman atau titik temu COD area Purwokerto"
                className="mt-1.5 w-full rounded-lg border border-control/55 bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/75 focus:border-ink focus:outline-none transition-colors"
              />
            </div>

            <motion.button
              type="submit"
              disabled={savingProfile}
              {...pressProps}
              className="min-h-11 rounded-full bg-chili px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-chili-hover disabled:opacity-60"
            >
              {savingProfile ? "Menyimpan..." : "Simpan Perubahan Profil"}
            </motion.button>
          </form>
        </section>

        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-subtle bg-surface p-6">
            <h2 className="font-display text-xl font-semibold text-ink">
              Ganti Kata Sandi
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Masukkan kata sandi saat ini sebelum mengatur kata sandi baru.
            </p>

            {passErr && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-chili/50 bg-[var(--tint-chili-soft)] px-3.5 py-2.5 text-xs font-medium text-chili-hover"
              >
                {passErr}
              </div>
            )}
            {passMsg && (
              <div className="mt-3 rounded-xl border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--tint-forest-ink)]">
                {passMsg}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="pass-current"
                  className="block text-xs font-medium text-muted"
                >
                  Kata Sandi Saat Ini
                </label>
                <input
                  id="pass-current"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-lg border border-control/55 bg-canvas px-3.5 text-sm text-ink focus:border-ink focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label
                  htmlFor="pass-new"
                  className="block text-xs font-medium text-muted"
                >
                  Kata Sandi Baru (min. 6 karakter)
                </label>
                <input
                  id="pass-new"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-lg border border-control/55 bg-canvas px-3.5 text-sm text-ink focus:border-ink focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label
                  htmlFor="pass-confirm"
                  className="block text-xs font-medium text-muted"
                >
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  id="pass-confirm"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-lg border border-control/55 bg-canvas px-3.5 text-sm text-ink focus:border-ink focus:outline-none transition-colors"
                />
              </div>
              <motion.button
                type="submit"
                disabled={savingPass}
                {...pressProps}
                className="min-h-11 w-full rounded-full border border-subtle bg-sand px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-control disabled:opacity-60"
              >
                {savingPass ? "Memperbarui..." : "Perbarui Kata Sandi"}
              </motion.button>
            </form>
          </section>

          <section className="rounded-2xl border border-subtle bg-surface p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">
                Pesanan Terbaru
              </h2>
              <Link
                href="/cek-pesanan"
                className="text-xs font-semibold text-forest hover:underline"
              >
                Lihat Semua
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="mt-3 rounded-xl border border-subtle bg-canvas p-4 text-xs text-muted">
                Belum ada pesanan di akun ini.{" "}
                <Link
                  href="/katalog"
                  className="font-semibold text-chili hover:underline"
                >
                  Mulai belanja di Katalog
                </Link>
                .
              </div>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {recentOrders.map((ord) => {
                  const meta = ORDER_STATUS_META[ord.status] || {
                    shortLabel: ord.status,
                  };
                  return (
                    <li key={ord.id || ord.order_code}>
                      <Link
                        href={`/cek-pesanan?code=${encodeURIComponent(
                          ord.order_code
                        )}&wa=${encodeURIComponent(ord.customer_whatsapp)}`}
                        className="block rounded-xl border border-subtle bg-canvas p-3 transition-colors hover:border-control"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-ink tabular-nums">
                            {ord.order_code}
                          </span>
                          <span className="rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                            {meta.shortLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted tabular-nums">
                          {formatRupiah(ord.total_amount)} · {ord.courier}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
