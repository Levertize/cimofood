"use client";

import { motion } from "motion/react";
import { getOrderFlowStepIndex } from "@/lib/constants";
import {
  EASE,
  SPRING,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";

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
      className="h-6 w-6"
      aria-hidden="true"
      focusable="false"
    >
      <motion.rect
        x="7"
        y="7"
        width="8"
        height="8"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.75"
        {...draw(0.05)}
      />
      <motion.rect
        x="21"
        y="7"
        width="8"
        height="8"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.75"
        {...draw(0.12)}
      />
      <motion.rect
        x="7"
        y="21"
        width="8"
        height="8"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.75"
        {...draw(0.18)}
      />
      <rect x="9.7" y="9.7" width="2.6" height="2.6" fill="currentColor" />
      <rect x="23.7" y="9.7" width="2.6" height="2.6" fill="currentColor" />
      <rect x="9.7" y="23.7" width="2.6" height="2.6" fill="currentColor" />
      <motion.path
        d="M21 21h3v3h-3zM26 21h3v2M21 27h3M26 26h3v3h-3"
        stroke="currentColor"
        strokeWidth="1.75"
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
      className="h-6 w-6"
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d="M18 5.5 28 9.2v8.2c0 6.2-4.1 10.7-10 13.1-5.9-2.4-10-6.9-10-13.1V9.2L18 5.5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
        {...draw(0.08)}
      />
      <motion.path
        d="M13.5 18.2 16.7 21.4 23 14.8"
        stroke="currentColor"
        strokeWidth="2"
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
      className="h-6 w-6"
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d="M18 6.5 29 12.2v11.6L18 29.5 7 23.8V12.2L18 6.5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
        {...draw(0.08)}
      />
      <motion.path
        d="M7 12.2 18 18l11-5.8M18 18v11.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
        {...draw(0.2)}
      />
      <motion.path
        d="M12.5 9.3 23.5 15.1"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        {...draw(0.28)}
      />
    </svg>
  );
}

function DeliveryTruckSvg({ reached, active, reduceMotion }) {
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
      className="h-6 w-6"
      aria-hidden="true"
      focusable="false"
    >
      <motion.g
        initial={reduceMotion || !reached ? false : { x: -4, opacity: 0.6 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.16, ease: EASE.out }}
      >
        <path
          d="M7 11.5h13.5v12H7a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 7 11.5Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M20.5 15h5.2l3.8 4.2v4.3h-9V15Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <circle
          cx="11.5"
          cy="25"
          r="2.5"
          fill={active ? "var(--brand-forest)" : "var(--bg-surface)"}
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <circle
          cx="25"
          cy="25"
          r="2.5"
          fill={active ? "var(--brand-forest)" : "var(--bg-surface)"}
          stroke="currentColor"
          strokeWidth="1.75"
        />
      </motion.g>
      <motion.path
        d="M3.5 15.5h2M2.5 19h3"
        stroke="currentColor"
        strokeWidth="1.6"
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
      className="h-6 w-6"
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d="M18 5.5 21 8l3.9-.3 1.4 3.6 3.5 1.6-.6 3.8 2.3 3.1-2.3 3.1.6 3.8-3.5 1.6-1.4 3.6-3.9-.3-3 2.5-3-2.5-3.9.3-1.4-3.6-3.5-1.6.6-3.8-2.3-3.1 2.3-3.1-.6-3.8 3.5-1.6 1.4-3.6L15 8l3-2.5Z"
        stroke="currentColor"
        strokeWidth="1.65"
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
          animate={{ scale: [0.7, 1.08, 1], opacity: [0, 1, 0.7] }}
          transition={{ duration: 0.6, delay: 0.45, ease: EASE.out }}
          style={{ transformOrigin: "18px 18px" }}
        >
          <path
            d="M18 1.6v1.6M33.2 18h-1.6M4.4 18H2.8M29 7l-1.1 1.1M7 7l1.1 1.1"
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
      className="h-7 w-7"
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
        className="flex items-start gap-4 rounded-2xl border border-chili/35 bg-[var(--tint-chili-soft)] p-4 sm:p-5"
      >
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-chili/30 bg-surface text-[var(--accent-chili-text)]">
          <CancelledReceiptSvg reduceMotion={reduceMotion} />
        </div>
        <div>
          <p className="text-sm font-bold text-ink">Pesanan Dibatalkan</p>
          <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
            {cancelReason ||
              "Pesanan ini sudah dibatalkan dan stok produk otomatis dikembalikan. Kamu bisa membuat pesanan baru kapan saja lewat halaman Katalog."}
          </p>
        </div>
      </div>
    );
  }

  const currentIdx = Math.max(0, getOrderFlowStepIndex(status));
  const progressRatio = currentIdx === 0 ? 0.04 : currentIdx / 4;

  const steps = [
    {
      id: "unpaid",
      num: "01",
      title: isCodCash ? "Pesanan Masuk" : "Belum Bayar",
      desc: isCodCash
        ? "COD tunai tercatat & stok dikunci"
        : "Bayar QRIS & unggah bukti (24 jam)",
      Icon: UnpaidQrisSvg,
    },
    {
      id: "verify",
      num: "02",
      title: isCodCash ? "Konfirmasi COD" : "Verifikasi Bayar",
      desc: isCodCash
        ? "Siap langsung dikemas tanpa QRIS"
        : "Admin cek foto bukti bayar QRIS",
      Icon: VerifyPaymentSvg,
    },
    {
      id: "packing",
      num: "03",
      title: "Sedang Dikemas",
      desc: "SOP 4 lapis & foto bukti packing",
      Icon: PackingBoxSvg,
    },
    {
      id: "shipping",
      num: "04",
      title: "Dikirim",
      desc: isOutOfTown ? "Kirim via ekspedisi Shopee" : "Diantar kurir COD",
      Icon: DeliveryTruckSvg,
    },
    {
      id: "done",
      num: "05",
      title: "Selesai",
      desc: "Tiba utuh & diterima pembeli",
      Icon: CompletedSealSvg,
    },
  ];

  const statusHint =
    currentIdx === 4
      ? "Tuntas · 5 dari 5"
      : `Tahap ${currentIdx + 1} dari 5`;

  return (
    <div className="rounded-2xl border border-subtle bg-canvas p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">
          Progres Pesanan
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-3 py-0.5 text-[11px] font-bold text-[var(--tint-forest-ink)] tabular-nums">
          <span
            className="h-1.5 w-1.5 rounded-full bg-forest"
            aria-hidden="true"
          />
          <span>{statusHint}</span>
        </span>
      </div>

      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute left-[10%] right-[10%] top-[23px] h-2"
        >
          <svg
            viewBox="0 0 800 8"
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
          >
            <line
              x1="0"
              y1="4"
              x2="800"
              y2="4"
              stroke="var(--border-subtle)"
              strokeWidth="2.5"
              strokeDasharray="6 6"
              strokeLinecap="round"
            />
            <motion.path
              d="M 0 4 H 800"
              fill="none"
              stroke="var(--brand-forest)"
              strokeWidth="3"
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
                {idx < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`md:hidden absolute left-[23px] top-[50px] -bottom-3 w-[2px] ${
                      idx < currentIdx ? "bg-forest" : "bg-subtle"
                    }`}
                  />
                )}

                <div className="relative z-10 shrink-0">
                  <motion.div
                    initial={reduceMotion ? false : { scale: 0.9, opacity: 0.5 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{
                      ...SPRING.pop,
                      delay: reduceMotion ? 0 : idx * 0.08,
                    }}
                    className={`grid h-12 w-12 place-items-center rounded-full border-2 transition-colors ${
                      isCurrent
                        ? "border-forest bg-forest text-white shadow-[0_6px_18px_rgba(31,78,61,0.22)] ring-4 ring-[var(--tint-forest-soft)]"
                        : reached
                        ? "border-forest bg-surface text-forest"
                        : "border-dashed border-control bg-surface text-muted"
                    }`}
                  >
                    <StepIcon
                      reached={reached}
                      active={isCurrent}
                      reduceMotion={reduceMotion}
                    />
                  </motion.div>

                  {isPassed && (
                    <motion.span
                      initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{
                        ...SPRING.pop,
                        delay: reduceMotion ? 0 : 0.2 + idx * 0.08,
                      }}
                      className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full border-2 border-canvas bg-forest text-white"
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 12 12"
                        className="h-2.5 w-2.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M2.5 6.3 5 8.8 9.5 3.5" />
                      </svg>
                    </motion.span>
                  )}
                </div>

                <div className="min-w-0 pt-0.5 md:pt-0">
                  <p
                    className={`text-[10px] font-semibold uppercase tracking-[0.06em] tabular-nums ${
                      reached ? "text-forest" : "text-muted"
                    }`}
                  >
                    Tahap {step.num}
                  </p>
                  <p
                    className={`mt-0.5 font-display text-sm font-bold leading-snug ${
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
