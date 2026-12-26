"use client";

import { motion } from "motion/react";
import { getOrderFlowStepIndex } from "@/lib/constants";
import { EASE, SPRING, useSafeReducedMotion } from "@/lib/motion-tokens";

function UnpaidQrisSvg({ reached, reduceMotion }) {
  const draw = (delay) =>
    reduceMotion || !reached
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0.45 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { duration: 0.45, delay, ease: EASE.out },
        };

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className="h-5 w-5 sm:h-[22px] sm:w-[22px]"
      aria-hidden="true"
      focusable="false"
    >
      <motion.rect
        x="6.5"
        y="6.5"
        width="8.5"
        height="8.5"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.8"
        {...draw(0.05)}
      />
      <motion.rect
        x="21"
        y="6.5"
        width="8.5"
        height="8.5"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.8"
        {...draw(0.12)}
      />
      <motion.rect
        x="6.5"
        y="21"
        width="8.5"
        height="8.5"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.8"
        {...draw(0.18)}
      />
      <rect x="9.5" y="9.5" width="2.5" height="2.5" fill="currentColor" />
      <rect x="24" y="9.5" width="2.5" height="2.5" fill="currentColor" />
      <rect x="9.5" y="24" width="2.5" height="2.5" fill="currentColor" />
      <motion.path
        d="M21 21h3.2v3.2H21zM26.5 21h3v2.2M21 27.2h3.2M26.5 26.2h3v3.3h-3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...draw(0.24)}
      />
    </svg>
  );
}

function VerifyPaymentSvg({ reached, reduceMotion }) {
  const draw = (delay) =>
    reduceMotion || !reached
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0.45 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { duration: 0.45, delay, ease: EASE.out },
        };

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className="h-5 w-5 sm:h-[22px] sm:w-[22px]"
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d="M18 5.2 28.2 9v8.4c0 6.3-4.2 10.9-10.2 13.4C12 28.3 7.8 23.7 7.8 17.4V9L18 5.2Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        {...draw(0.08)}
      />
      <motion.path
        d="M13.4 18.2 16.7 21.5 23.1 14.8"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...draw(0.24)}
      />
    </svg>
  );
}

function PackingBoxSvg({ reached, reduceMotion }) {
  const draw = (delay) =>
    reduceMotion || !reached
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0.45 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { duration: 0.45, delay, ease: EASE.out },
        };

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className="h-5 w-5 sm:h-[22px] sm:w-[22px]"
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d="M18 6.2 29.2 12v12L18 29.8 6.8 24V12L18 6.2Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        {...draw(0.08)}
      />
      <motion.path
        d="M6.8 12 18 18l11.2-6M18 18v11.8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
        {...draw(0.2)}
      />
      <motion.path
        d="M12.4 9.1 23.6 15"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        {...draw(0.28)}
      />
    </svg>
  );
}

function DeliveryTruckSvg({ reached, filled, reduceMotion }) {
  const draw = (delay) =>
    reduceMotion || !reached
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0.45 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { duration: 0.45, delay, ease: EASE.out },
        };

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className="h-5 w-5 sm:h-[22px] sm:w-[22px]"
      aria-hidden="true"
      focusable="false"
    >
      <motion.g
        initial={reduceMotion || !reached ? false : { x: -4, opacity: 0.6 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.16, ease: EASE.out }}
      >
        <path
          d="M7 11.2h13.5v12.3H7a1.5 1.5 0 0 1-1.5-1.5v-9.3A1.5 1.5 0 0 1 7 11.2Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M20.5 14.8h5.3l3.7 4.2v4.5h-9v-8.7Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle
          cx="11.5"
          cy="25"
          r="2.5"
          fill={filled ? "var(--brand-forest)" : "var(--bg-surface)"}
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <circle
          cx="25"
          cy="25"
          r="2.5"
          fill={filled ? "var(--brand-forest)" : "var(--bg-surface)"}
          stroke="currentColor"
          strokeWidth="1.8"
        />
      </motion.g>
      <motion.path
        d="M3.2 15.4h2.1M2.4 19h3"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        {...draw(0.28)}
      />
    </svg>
  );
}

function CompletedSealSvg({ reached, active, reduceMotion }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className="h-5 w-5 sm:h-[22px] sm:w-[22px]"
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d="M18 5.4 21 7.9l3.9-.3 1.4 3.6 3.5 1.6-.6 3.8 2.3 3.1-2.3 3.1.6 3.8-3.5 1.6-1.4 3.6-3.9-.3-3 2.5-3-2.5-3.9.3-1.4-3.6-3.5-1.6.6-3.8-2.3-3.1 2.3-3.1-.6-3.8 3.5-1.6 1.4-3.6L15 7.9l3-2.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
        initial={reduceMotion || !reached ? false : { scale: 0.85, opacity: 0.4 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ ...SPRING.pop, delay: 0.28 }}
        style={{ transformOrigin: "18px 18px" }}
      />
      <motion.path
        d="M12.8 18.4l3.5 3.5 7.2-7.6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduceMotion || !reached ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.42, delay: 0.36, ease: EASE.out }}
      />
      {active && !reduceMotion && (
        <motion.g
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: [0.7, 1.08, 1], opacity: [0, 1, 0.75] }}
          transition={{ duration: 0.6, delay: 0.45, ease: EASE.out }}
          style={{ transformOrigin: "18px 18px" }}
        >
          <path
            d="M18 1.5v1.6M33.3 18h-1.6M4.3 18H2.7M29 7l-1.1 1.1M7 7l1.1 1.1"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </motion.g>
      )}
    </svg>
  );
}

function CancelledReceiptSvg({ reduceMotion }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className="h-6 w-6"
      aria-hidden="true"
      focusable="false"
    >
      <motion.circle
        cx="18"
        cy="18"
        r="12.5"
        stroke="currentColor"
        strokeWidth="1.8"
        initial={reduceMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.45, ease: EASE.out }}
      />
      <motion.path
        d="M13.2 13.2l9.6 9.6M22.8 13.2l-9.6 9.6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        initial={reduceMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35, delay: 0.18, ease: EASE.out }}
      />
    </svg>
  );
}

export function OrderProgressTracker({
  status,
  isOutOfTown = false,
  isCodCash = false,
  cancelReason = "",
}) {
  const reduceMotion = useSafeReducedMotion();

  if (status === "dibatalkan") {
    return (
      <div
        role="status"
        className="flex items-start gap-4 rounded-2xl border border-chili/35 bg-[var(--tint-chili-soft)] p-5"
      >
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-chili/30 bg-surface text-[var(--accent-chili-text)]">
          <CancelledReceiptSvg reduceMotion={reduceMotion} />
        </div>
        <div className="min-w-0">
          <p className="font-display text-base font-semibold text-ink">
            Pesanan Dibatalkan
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
            {cancelReason ||
              "Pesanan ini sudah dibatalkan dan stok produk otomatis dikembalikan. Kamu bisa membuat pesanan baru kapan saja lewat halaman Katalog."}
          </p>
        </div>
      </div>
    );
  }

  const currentIdx = Math.max(0, getOrderFlowStepIndex(status));
  const progressRatio = currentIdx === 0 ? 0 : currentIdx / 4;

  const steps = [
    {
      id: "unpaid",
      title: isCodCash ? "Pesanan Masuk" : "Belum Bayar",
      desc: isCodCash
        ? "COD tercatat & stok dikunci"
        : "Bayar QRIS & unggah bukti 24 jam",
      Icon: UnpaidQrisSvg,
    },
    {
      id: "verify",
      title: isCodCash ? "Konfirmasi COD" : "Verifikasi Bayar",
      desc: isCodCash
        ? "Langsung dikemas tanpa QRIS"
        : "Admin cek foto bukti bayar",
      Icon: VerifyPaymentSvg,
    },
    {
      id: "packing",
      title: "Sedang Dikemas",
      desc: "SOP 4 lapis & foto packing",
      Icon: PackingBoxSvg,
    },
    {
      id: "shipping",
      title: "Dikirim",
      desc: isOutOfTown ? "Ekspedisi Shopee" : "COD Purwokerto",
      Icon: DeliveryTruckSvg,
    },
    {
      id: "done",
      title: "Selesai",
      desc: "Tiba utuh & diterima",
      Icon: CompletedSealSvg,
    },
  ];

  const statusHint =
    currentIdx === 4 ? "Tuntas · 5 dari 5" : `Tahap ${currentIdx + 1} dari 5`;

  return (
    <div className="rounded-2xl border border-subtle bg-canvas p-5 sm:p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
          Progres Pesanan
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-sand px-3.5 py-1 text-xs font-semibold text-forest tabular-nums">
          <span
            className="h-1.5 w-1.5 rounded-full bg-forest"
            aria-hidden="true"
          />
          <span>{statusHint}</span>
        </span>
      </div>

      <div className="relative">
        {/* Desktop horizontal dashed base track + animated solid forest progress */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute left-[10%] right-[10%] top-[23px] h-1"
        >
          <svg
            viewBox="0 0 800 4"
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
          >
            <line
              x1="0"
              y1="2"
              x2="800"
              y2="2"
              stroke="var(--border-subtle)"
              strokeWidth="2"
              strokeDasharray="6 6"
              strokeLinecap="round"
            />
            <motion.path
              d="M 0 2 H 800"
              fill="none"
              stroke="var(--brand-forest)"
              strokeWidth="2.5"
              strokeLinecap="round"
              initial={reduceMotion ? false : { pathLength: 0 }}
              animate={{ pathLength: progressRatio }}
              transition={{ duration: 0.72, ease: EASE.out }}
            />
          </svg>
        </div>

        <ol className="grid grid-cols-1 gap-4 md:grid-cols-5 md:gap-3">
          {steps.map((step, idx) => {
            const reached = idx <= currentIdx;
            const isCurrent = idx === currentIdx;
            const isPassed = idx < currentIdx || (idx === 4 && currentIdx === 4);
            const StepIcon = step.Icon;

            return (
              <li
                key={step.id}
                aria-current={isCurrent ? "step" : undefined}
                className="relative flex items-start gap-3.5 md:flex-col md:items-center md:text-center"
              >
                {/* Mobile vertical connector */}
                {idx < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`md:hidden absolute left-[23px] top-[52px] -bottom-3 w-0 border-l-2 ${
                      idx < currentIdx
                        ? "border-solid border-forest"
                        : "border-dashed border-subtle"
                    }`}
                  />
                )}

                <div className="relative z-10 shrink-0">
                  <motion.div
                    initial={reduceMotion ? false : { scale: 0.9, opacity: 0.5 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{
                      ...SPRING.pop,
                      delay: reduceMotion ? 0 : idx * 0.07,
                    }}
                    className={`grid h-12 w-12 place-items-center rounded-full transition-colors ${
                      isCurrent
                        ? "border-2 border-forest bg-forest text-white ring-4 ring-[var(--tint-forest-soft)]"
                        : reached
                        ? "border-2 border-forest bg-forest text-white"
                        : "border border-subtle bg-surface text-muted"
                    }`}
                  >
                    <StepIcon
                      reached={reached}
                      active={isCurrent}
                      filled={reached}
                      reduceMotion={reduceMotion}
                    />
                  </motion.div>

                  {isPassed && (
                    <motion.span
                      initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{
                        ...SPRING.pop,
                        delay: reduceMotion ? 0 : 0.18 + idx * 0.07,
                      }}
                      className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full border-2 border-canvas bg-forest text-white"
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 12 12"
                        className="h-2.5 w-2.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M2.5 6.3 5 8.8 9.5 3.5" />
                      </svg>
                    </motion.span>
                  )}
                </div>

                <div className="min-w-0 pt-1 md:pt-0.5">
                  <p
                    className={`text-xs font-semibold leading-snug sm:text-[13px] ${
                      reached ? "text-ink" : "text-muted"
                    }`}
                  >
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                    {step.desc}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
