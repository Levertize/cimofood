"use client";

import { motion } from "motion/react";
import { getOrderFlowStepIndex } from "@/lib/constants";
import {
  EASE,
  SPRING,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";

function PendingReceiptSvg({ reached, active, reduceMotion }) {
  const draw = (delay) =>
    reduceMotion || !reached
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0.4 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { duration: 0.5, delay, ease: EASE.out },
        };

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className="h-7 w-7"
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d="M9 6.5h13a2 2 0 0 1 2 2v18.5l-2.8-2-2.7 2-2.7-2-2.8 2-2.7-2-2.3 1.7V8.5a2 2 0 0 1 1-1.73Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...draw(0.06)}
      />
      <motion.path
        d="M12.5 12h6M12.5 16h8M12.5 20h4.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        {...draw(0.18)}
      />
      <motion.path
        d="M23 19.5c3.3 0 6 2.2 6 5 0 1.1-.45 2.1-1.2 2.9l.7 2.4-2.5-.8c-.9.3-1.9.5-3 .5-3.3 0-6-2.2-6-5s2.7-5 6-5Z"
        fill={active ? "currentColor" : "var(--bg-surface)"}
        fillOpacity={active ? "0.14" : "1"}
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
        initial={reduceMotion ? false : { scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ ...SPRING.pop, delay: 0.2 }}
        style={{ transformOrigin: "23px 24.5px" }}
      />
      <circle cx="21" cy="24.5" r="0.9" fill="currentColor" />
      <circle cx="23.5" cy="24.5" r="0.9" fill="currentColor" />
      <circle cx="26" cy="24.5" r="0.9" fill="currentColor" />
    </svg>
  );
}

function DeliveryTruckSvg({ reached, active, reduceMotion }) {
  const draw = (delay) =>
    reduceMotion || !reached
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0.4 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { duration: 0.5, delay, ease: EASE.out },
        };

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className="h-7 w-7"
      aria-hidden="true"
      focusable="false"
    >
      <motion.g
        initial={reduceMotion || !reached ? false : { x: -4, opacity: 0.6 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.55, delay: 0.22, ease: EASE.out }}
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
        <path
          d="M11 11.5v4.5h4.5v-4.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="11.5"
          cy="25"
          r="2.6"
          fill={active ? "var(--brand-forest)" : "var(--bg-surface)"}
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <circle
          cx="25"
          cy="25"
          r="2.6"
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
        {...draw(0.32)}
      />
    </svg>
  );
}

function CompletedSealSvg({ reached, active, reduceMotion }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className="h-7 w-7"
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
        transition={{ ...SPRING.pop, delay: 0.36 }}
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
        transition={{ duration: 0.45, delay: 0.46, ease: EASE.out }}
      />
      {active && !reduceMotion && (
        <motion.g
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: [0.7, 1.08, 1], opacity: [0, 1, 0.7] }}
          transition={{ duration: 0.65, delay: 0.56, ease: EASE.out }}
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

export function OrderProgressTracker({ status, isOutOfTown = false }) {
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
            Pesanan ini sudah dibatalkan oleh admin atau sesuai konfirmasi di
            WhatsApp. Kamu bisa membuat pesanan baru kapan saja lewat halaman
            Katalog.
          </p>
        </div>
      </div>
    );
  }

  const currentIdx = Math.max(0, getOrderFlowStepIndex(status));
  const progressRatio = currentIdx === 0 ? 0.06 : currentIdx === 1 ? 0.5 : 1;

  const steps = [
    {
      id: "pending",
      num: "01",
      title: "Pending",
      desc: "Konfirmasi stok & total via WhatsApp",
      Icon: PendingReceiptSvg,
    },
    {
      id: "process",
      num: "02",
      title: "Diproses / Dikirim",
      desc: isOutOfTown
        ? "Packing 4 lapis & kirim lewat Shopee"
        : "Packing 4 lapis & antar COD Purwokerto",
      Icon: DeliveryTruckSvg,
    },
    {
      id: "done",
      num: "03",
      title: "Selesai",
      desc: "Pesanan tiba utuh & diterima pembeli",
      Icon: CompletedSealSvg,
    },
  ];

  const statusHint =
    currentIdx === 2
      ? "Tuntas · 3 dari 3"
      : `Tahap ${currentIdx + 1} dari 3`;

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
          className="pointer-events-none hidden sm:block absolute left-[16.6667%] right-[16.6667%] top-[27px] h-2"
        >
          <svg
            viewBox="0 0 600 8"
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
          >
            <line
              x1="0"
              y1="4"
              x2="600"
              y2="4"
              stroke="var(--border-subtle)"
              strokeWidth="2.5"
              strokeDasharray="6 6"
              strokeLinecap="round"
            />
            <motion.path
              d="M 0 4 H 600"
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

        <ol className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-4">
          {steps.map((step, idx) => {
            const reached = idx <= currentIdx;
            const isCurrent = idx === currentIdx;
            const isPassed = idx < currentIdx || (idx === 2 && currentIdx === 2);
            const StepIcon = step.Icon;

            return (
              <li
                key={step.id}
                aria-current={isCurrent ? "step" : undefined}
                className="relative flex items-start gap-4 sm:flex-col sm:items-center sm:text-center"
              >
                {idx < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`sm:hidden absolute left-[27px] top-[58px] -bottom-4 w-[2px] ${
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
                      delay: reduceMotion ? 0 : idx * 0.1,
                    }}
                    className={`grid h-14 w-14 place-items-center rounded-full border-2 transition-colors ${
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
                        delay: reduceMotion ? 0 : 0.25 + idx * 0.1,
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

                <div className="min-w-0 pt-1 sm:pt-0">
                  <p
                    className={`text-[11px] font-semibold uppercase tracking-[0.06em] tabular-nums ${
                      reached ? "text-forest" : "text-muted"
                    }`}
                  >
                    Tahap {step.num}
                  </p>
                  <p
                    className={`mt-0.5 font-display text-base font-bold leading-snug ${
                      reached ? "text-ink" : "text-muted"
                    }`}
                  >
                    {step.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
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
