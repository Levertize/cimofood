"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Dices, MessageCircle, RotateCw, Sparkles } from "lucide-react";
import { FLAVORS } from "@/data/cimoring";

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createSlicePath(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

// Deterministic radial confetti specs so bursts look balanced & vibrant every spin
const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2 + (i % 3) * 0.14;
  const dist = 165 + (i % 5) * 34;
  const endX = Math.round(Math.cos(angle) * dist);
  const endY = Math.round(Math.sin(angle) * dist - 24);
  const shapes = ["rect", "diamond", "pill", "dot"];
  return {
    id: i,
    x: endX,
    y: endY,
    fallY: endY + 70 + (i % 4) * 20,
    rotate: (i % 2 === 0 ? 1 : -1) * (180 + (i % 5) * 75),
    delay: (i % 6) * 0.025,
    shape: shapes[i % shapes.length],
    colorSlot: i % 5,
  };
});

function ConfettiBurst({ burstKey, accentColor }) {
  const palette = [accentColor, "#ffe14d", "#ff6b35", "#fffdf5", "#4ade80"];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-1/2 z-30 h-0 w-0"
    >
      {CONFETTI_PIECES.map((piece) => {
        const bg = palette[piece.colorSlot];
        const sizeClass =
          piece.shape === "pill"
            ? "h-2.5 w-6 rounded-full"
            : piece.shape === "dot"
              ? "h-3.5 w-3.5 rounded-full"
              : piece.shape === "diamond"
                ? "h-4 w-4 rotate-45 rounded-[2px]"
                : "h-3 w-5 rounded-[3px]";

        return (
          <motion.span
            key={`${burstKey}-${piece.id}`}
            initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 }}
            animate={{
              x: [0, piece.x * 0.85, piece.x],
              y: [0, piece.y, piece.fallY],
              scale: [0, 1.25, 0.9, 0.55],
              rotate: [0, piece.rotate * 0.6, piece.rotate],
              opacity: [1, 1, 1, 0],
            }}
            transition={{
              duration: 1.25,
              delay: piece.delay,
              ease: [0.16, 1, 0.3, 1],
            }}
            className={`absolute -top-2 -left-2 border-2 border-[#1c1710] shadow-[2px_2px_0_#1c1710] ${sizeClass}`}
            style={{ backgroundColor: bg }}
          />
        );
      })}
    </div>
  );
}

export default function FlavorWheel({ onSelectForWhatsApp }) {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState(null);
  const [burstKey, setBurstKey] = useState(0);

  const spinWheel = () => {
    if (isSpinning) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const pickedIndex = Math.floor(Math.random() * FLAVORS.length);
    const sliceCenter = pickedIndex * 60 + 30;
    const nextDelta =
      1800 + ((360 - sliceCenter - (rotation % 360) + 360) % 360);

    setIsSpinning(true);
    setWinner(null);
    setRotation((prev) => prev + nextDelta);

    window.setTimeout(
      () => {
        setIsSpinning(false);
        setWinner(FLAVORS[pickedIndex]);
        setBurstKey((k) => k + 1);
      },
      reducedMotion ? 50 : 2550
    );
  };

  return (
    <section
      id="putar"
      className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-20 text-center sm:px-6 lg:px-8 lg:py-28"
    >
      <div className="mx-auto max-w-2xl">
        <span className="font-display inline-flex items-center gap-1.5 rounded-full border-[3px] border-[#1c1710] bg-[#ff6b35] px-4 py-1.5 text-xs font-black text-[#1c1710] shadow-[4px_4px_0_#1c1710]">
          <Dices className="h-3.5 w-3.5" strokeWidth={2.5} />
          RODA RASA INTERAKTIF
        </span>

        <h2 className="font-display mt-4 text-3xl leading-[1.06] font-black tracking-tight text-white sm:text-5xl">
          Bingung pilih rasa?
          <br />
          Putar aja.
        </h2>

        <p className="mt-3 text-sm font-medium text-[#dbe4ff] sm:text-base">
          Klik roda atau tombol di bawah untuk mengacak 1 dari 6 varian Cimoring
          favoritmu—lalu langsung kirim tanya stok ke WhatsApp.
        </p>
      </div>

      {/* Wheel Assembly */}
      <div className="relative mx-auto mt-10 flex flex-col items-center">
        {/* Top Pointer with Winner Celebration Bounce */}
        <motion.div
          key={`pointer-${burstKey}`}
          aria-hidden="true"
          animate={
            winner
              ? { y: [0, -8, 4, -3, 0], scale: [1, 1.22, 0.94, 1.06, 1] }
              : { y: 0, scale: 1 }
          }
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="relative z-20 -mb-4 flex flex-col items-center"
        >
          <div className="h-0 w-0 border-x-[17px] border-t-[30px] border-x-transparent border-t-[#ffe14d] drop-shadow-[0_4px_0_#1c1710]" />
        </motion.div>

        <div className="relative flex items-center justify-center">
          {/* Celebratory Outer Ring Halo when a Winner Lands */}
          <AnimatePresence>
            {winner && !isSpinning && (
              <motion.div
                key={`halo-${burstKey}`}
                aria-hidden="true"
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{
                  scale: [0.96, 1.06, 1.02],
                  opacity: [0, 0.95, 0.65],
                }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.55, ease: "easeOut" }}
                className="pointer-events-none absolute -inset-3 rounded-full border-[5px] border-dashed"
                style={{ borderColor: winner.wheelColor }}
              />
            )}
          </AnimatePresence>

          {/* Pop-Brutalist Confetti Explosion */}
          {winner && !isSpinning && burstKey > 0 && (
            <ConfettiBurst
              burstKey={burstKey}
              accentColor={winner.wheelColor}
            />
          )}

          <button
            type="button"
            onClick={spinWheel}
            disabled={isSpinning}
            aria-label="Putar roda rasa Cimoring"
            className="group relative cursor-pointer rounded-full border-[6px] border-[#1c1710] bg-[#1c1710] p-0 shadow-[12px_12px_0_#1c1710] transition-transform active:scale-[0.985] disabled:cursor-wait"
            style={{
              width: "min(82vw, 420px)",
              aspectRatio: "1 / 1",
            }}
          >
            <svg
              viewBox="0 0 400 400"
              className="h-full w-full rounded-full"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition:
                  "transform 2.55s cubic-bezier(0.15, 0.82, 0.2, 1)",
              }}
            >
              {FLAVORS.map((flavor, idx) => {
                const startAngle = idx * 60;
                const endAngle = startAngle + 60;
                const midAngle = startAngle + 30;
                const labelPos = polarToCartesian(200, 200, 130, midAngle);
                const isWinnerSlice = winner?.id === flavor.id && !isSpinning;
                const isDimmed = Boolean(winner) && !isSpinning && !isWinnerSlice;

                return (
                  <g
                    key={flavor.id}
                    style={{
                      opacity: isDimmed ? 0.42 : 1,
                      transition: "opacity 0.35s ease",
                    }}
                  >
                    <path
                      d={createSlicePath(200, 200, 198, startAngle, endAngle)}
                      fill={flavor.wheelColor}
                      stroke={isWinnerSlice ? "#fffdf5" : "#1c1710"}
                      strokeWidth={isWinnerSlice ? "7" : "5"}
                    />
                    {isWinnerSlice && (
                      <path
                        d={createSlicePath(200, 200, 192, startAngle + 1.5, endAngle - 1.5)}
                        fill="none"
                        stroke="#1c1710"
                        strokeWidth="4"
                        strokeDasharray="10 6"
                      />
                    )}
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      fill={flavor.wheelText}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${midAngle}, ${labelPos.x}, ${labelPos.y})`}
                      style={{
                        fontFamily: "var(--font-display), sans-serif",
                        fontWeight: 900,
                        fontSize: isWinnerSlice ? "16.5px" : "15px",
                        letterSpacing: "-0.02em",
                      }}
                    >
                      {flavor.shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Upright Center Hub Overlay (stays readable, morphs into winning flavor photo!) */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <motion.div
                key={winner ? `hub-${winner.id}` : "hub-idle"}
                initial={{ scale: 0.72, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 360, damping: 20 }}
                className="relative flex h-[92px] w-[92px] items-center justify-center overflow-hidden rounded-full border-[5px] border-[#1c1710] bg-[#fffdf5] shadow-[0_4px_0_#1c1710] sm:h-[104px] sm:w-[104px]"
              >
                {winner && !isSpinning ? (
                  <>
                    <img
                      src={winner.image}
                      alt={winner.name}
                      width={120}
                      height={120}
                      className="h-full w-full object-cover"
                    />
                    <span
                      className="font-display absolute inset-x-0 bottom-0 border-t-2 border-[#1c1710] py-0.5 text-[9px] font-black uppercase"
                      style={{
                        backgroundColor: winner.wheelColor,
                        color: winner.wheelText,
                      }}
                    >
                      {winner.shortLabel}
                    </span>
                  </>
                ) : (
                  <span className="font-display text-xs font-black tracking-tight text-[#1c1710] sm:text-sm">
                    {isSpinning ? "..." : "PUTAR"}
                  </span>
                )}
              </motion.div>
            </div>
          </button>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={spinWheel}
            disabled={isSpinning}
            className="btn-pop btn-pop-yellow rounded-xl px-7 py-4 text-sm disabled:opacity-75"
          >
            <RotateCw
              className={`h-4 w-4 ${isSpinning ? "animate-spin" : ""}`}
              strokeWidth={2.7}
            />
            <span>
              {isSpinning
                ? "Memutar rasa..."
                : winner
                  ? "Putar Lagi"
                  : "Putar Rasa"}
            </span>
          </button>
        </div>

        {/* Live Result Card */}
        <div
          aria-live="polite"
          className="mt-6 min-h-[120px] w-full max-w-xl"
        >
          <AnimatePresence mode="wait">
            {winner && (
              <motion.div
                key={winner.id}
                initial={{ opacity: 0, y: 20, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 340, damping: 22 }}
                className="brutal-panel relative overflow-hidden rounded-2xl bg-[#fffdf5] text-left text-[#1c1710]"
              >
                {/* Winning Flavor Accent Strip */}
                <div
                  className="font-display flex items-center justify-between border-b-[3px] border-[#1c1710] px-4 py-1.5 text-[11px] font-black uppercase tracking-wide"
                  style={{
                    backgroundColor: winner.wheelColor,
                    color: winner.wheelText,
                  }}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={2.6} />
                    Rasa Terpilih!
                  </span>
                  <span>{winner.tag}</span>
                </div>

                <div className="flex flex-col items-center gap-4 p-4 sm:flex-row sm:p-5">
                  <img
                    src={winner.image}
                    alt={`Hasil roda rasa ${winner.name}`}
                    width={120}
                    height={90}
                    className="h-20 w-24 flex-none rounded-lg border-[3px] border-[#1c1710] object-cover"
                  />
                  <div className="flex-1 text-center sm:text-left">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#1d3fd6]">
                      Kamu dapat rasa:
                    </div>
                    <div className="font-display text-xl font-black text-[#1c1710]">
                      {winner.name}
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-[#4a4237]">
                      {winner.tagline}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectForWhatsApp(winner, { replace: true })
                    }
                    className="btn-pop btn-pop-orange w-full rounded-xl px-4 py-3 text-xs sm:w-auto"
                  >
                    <MessageCircle className="h-4 w-4" strokeWidth={2.5} />
                    <span>Buat Draft WA</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
