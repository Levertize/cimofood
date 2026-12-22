"use client";

import { useEffect, useRef, useState } from "react";
import { PAYMENT_DEADLINE_HOURS } from "@/lib/constants";

const DEADLINE_MS = PAYMENT_DEADLINE_HOURS * 60 * 60 * 1000;

export function resolveOrderExpiryMs(expiresAt, createdAt) {
  if (expiresAt) {
    const parsed = new Date(expiresAt).getTime();
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }
  if (createdAt) {
    const parsed = new Date(createdAt).getTime();
    if (!Number.isNaN(parsed) && parsed > 0) return parsed + DEADLINE_MS;
  }
  return 0;
}

export function formatDeadlineWib(expiresAtMs) {
  if (!expiresAtMs) return "";
  try {
    return new Date(expiresAtMs).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function formatRemainingCompact(expiresAtMs, nowMs) {
  if (!expiresAtMs || !nowMs) return "";
  const diff = expiresAtMs - nowMs;
  if (diff <= 0) return "Waktu habis";
  const totalMinutes = Math.floor(diff / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}j ${minutes}m tersisa`;
  const seconds = Math.floor((diff % 60000) / 1000);
  return `${minutes}m ${seconds}d tersisa`;
}

function formatClockParts(diffMs) {
  const safe = Math.max(0, diffMs);
  const totalSec = Math.floor(safe / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
  };
}

export function OrderCountdown({
  expiresAt,
  createdAt,
  onExpired,
  compact = false,
}) {
  const targetMs = resolveOrderExpiryMs(expiresAt, createdAt);
  const [nowMs, setNowMs] = useState(null);
  const expiredNotifiedRef = useRef(false);

  useEffect(() => {
    if (!targetMs) return undefined;
    expiredNotifiedRef.current = false;

    const tick = () => {
      const current = Date.now();
      setNowMs(current);
      if (current >= targetMs && !expiredNotifiedRef.current) {
        expiredNotifiedRef.current = true;
        onExpired?.();
      }
    };

    const immediateTimer = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(immediateTimer);
      window.clearInterval(interval);
    };
  }, [targetMs, onExpired]);

  if (!targetMs) return null;

  const remainingMs = nowMs !== null ? Math.max(0, targetMs - nowMs) : null;
  const isExpired = remainingMs !== null && remainingMs <= 0;
  const isUrgent =
    remainingMs !== null && remainingMs > 0 && remainingMs <= 2 * 60 * 60 * 1000;
  const parts = remainingMs !== null ? formatClockParts(remainingMs) : null;
  const deadlineText = formatDeadlineWib(targetMs);

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
          isExpired || isUrgent
            ? "bg-chili text-white"
            : "bg-amber-bg text-white"
        }`}
      >
        {isExpired
          ? "Batas bayar habis"
          : parts
          ? `${parts.hours}:${parts.minutes}:${parts.seconds}`
          : `Batas ${deadlineText}`}
      </span>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-xl border p-4 space-y-2 ${
        isExpired || isUrgent
          ? "border-chili bg-[var(--tint-chili-soft)]"
          : "border-amber-bg/50 bg-sand"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className={`text-xs font-bold uppercase tracking-[0.04em] ${
            isExpired || isUrgent ? "text-chili-hover" : "text-amber-ink"
          }`}
        >
          {isExpired
            ? "Batas Waktu Pembayaran Berakhir"
            : "Batas Waktu Pembayaran QRIS"}
        </p>

        {parts ? (
          <div
            aria-label={`Sisa waktu ${parts.hours} jam ${parts.minutes} menit ${parts.seconds} detik`}
            className="inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums"
          >
            <span
              className={`rounded px-1.5 py-0.5 ${
                isExpired || isUrgent
                  ? "bg-chili text-white"
                  : "bg-ink text-canvas"
              }`}
            >
              {parts.hours}
            </span>
            <span className="text-ink">:</span>
            <span
              className={`rounded px-1.5 py-0.5 ${
                isExpired || isUrgent
                  ? "bg-chili text-white"
                  : "bg-ink text-canvas"
              }`}
            >
              {parts.minutes}
            </span>
            <span className="text-ink">:</span>
            <span
              className={`rounded px-1.5 py-0.5 ${
                isExpired || isUrgent
                  ? "bg-chili text-white"
                  : "bg-ink text-canvas"
              }`}
            >
              {parts.seconds}
            </span>
          </div>
        ) : (
          <span className="text-xs font-bold text-ink tabular-nums">
            {PAYMENT_DEADLINE_HOURS} jam
          </span>
        )}
      </div>

      <p className="text-xs leading-relaxed text-muted">
        {isExpired ? (
          "Waktu pembayaran 24 jam sudah lewat. Pesanan dibatalkan otomatis dan stok dikembalikan ke toko."
        ) : (
          <>
            Bayar dan unggah bukti QRIS sebelum{" "}
            <strong className="text-ink tabular-nums">{deadlineText}</strong>.
            Jika melewati batas waktu, pesanan otomatis dibatalkan dan stok
            dikembalikan.
          </>
        )}
      </p>
    </div>
  );
}
