"use client";

import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";

/**
 * HoldToReceive — a rubber stamp, waiting under the words.
 *
 *            ‘I am loved, and I love freely.’
 *
 *                      (●) ← an inked stamp face: rough edge, a paw
 *                 Hold to receive
 *
 * Press and hold (~0.9 s): the stamp sinks a little, a ring of ink draws
 * round it (and Sísí, on the sheet's edge, closes her eyes — onHeldChange).
 * When full: one light vibration (Android), the stamp lifts and leaves its
 * print — a ring, the paw, today's date — and onReceived(). Let go early:
 * the ring drains back. A short tap says how. Space / Enter too.
 */

const HOLD_MS = 900;
const INK = "#b5574a";

/** Sísí's single paw (the one that walks the home's line), in a 24 box */
export function PawShape() {
  return (
    <>
      <ellipse cx="12" cy="15.6" rx="5.2" ry="4.4" />
      <circle cx="5.4" cy="9.6" r="2.3" />
      <circle cx="9.5" cy="5.8" r="2.3" />
      <circle cx="14.5" cy="5.8" r="2.3" />
      <circle cx="18.6" cy="9.6" r="2.3" />
    </>
  );
}

const stampDate = () => new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase();

/** rubber texture: rough edges, and specks where the ink didn't take */
function InkFilter({ id, seed = 3, specks = "-2.2 2" }: { id: string; seed?: number; specks?: string }) {
  return (
    <filter id={id} x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="7" result="edge" />
      <feDisplacementMap in="SourceGraphic" in2="edge" scale="2.2" result="rough" />
      <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="3" seed={seed} result="grain" />
      <feColorMatrix in="grain" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${specks}`} result="take" />
      <feComposite in="rough" in2="take" operator="in" />
    </filter>
  );
}

/** the print it leaves: one rough ring, the paw, the date */
export function WalkStamp({ date, size = 104 }: { date: string; size?: number }) {
  return (
    <svg className="walk-stamp" viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <defs>
        <InkFilter id="ws-ink" />
      </defs>
      <g filter="url(#ws-ink)" fill="currentColor">
        <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="3.6" />
        <g transform="translate(33 17) scale(1.42)">
          <PawShape />
        </g>
        <text x="50" y="72" textAnchor="middle" fontSize="14" letterSpacing="1" fontFamily="var(--font-editorial)">
          {date}
        </text>
      </g>
    </svg>
  );
}

/** the stamp's face before it's pressed: inked all over, the paw left bare */
function StampFace({ fill }: { fill: number }) {
  const C = 2 * Math.PI * 47;
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden>
      <defs>
        {/* the face is inked evenly: only a few specks, a little lighter where the light falls */}
        <InkFilter id="sf-ink" seed={5} specks="-12 10.2" />
        <radialGradient id="sf-press" cx="0.42" cy="0.4">
          <stop offset="0" stopColor="#c06253" />
          <stop offset="1" stopColor="#a44c40" />
        </radialGradient>
        <mask id="sf-paw">
          <rect width="100" height="100" fill="#fff" />
          {/* about half the face, sitting a touch low of centre (the toes are light) */}
          <g transform="translate(23.6 25.2) scale(2.2)" fill="#000">
            <PawShape />
          </g>
        </mask>
      </defs>
      {/* the ink drawing round as you hold */}
      <circle
        cx="50"
        cy="50"
        r="47"
        fill="none"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - fill)}
        transform="rotate(-90 50 50)"
        opacity={fill > 0 ? 0.9 : 0}
      />
      <g filter="url(#sf-ink)">
        <circle cx="50" cy="50" r="40" fill="url(#sf-press)" mask="url(#sf-paw)" />
      </g>
    </svg>
  );
}

export function HoldToReceive({
  disabled,
  onReceived,
  onHeldChange,
}: {
  disabled?: boolean;
  onReceived: () => void;
  /** for Sísí on the sheet's edge: eyes closed while held */
  onHeldChange?: (held: boolean) => void;
}) {
  const [fill, setFill] = useState(0); // 0 → 1
  const [hint, setHint] = useState(false);
  const [done, setDone] = useState(false);
  const [held, setHeld] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const raf = useRef(0);
  const holding = useRef(false);
  const downAt = useRef(0);
  const level = useRef(0);
  const [date] = useState(stampDate);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => onHeldChange?.(held), [held, onHeldChange]);

  const run = () => {
    cancelAnimationFrame(raf.current);
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      // rises while held; drains back (a little faster) when let go
      level.current = holding.current ? Math.min(1, level.current + dt / HOLD_MS) : Math.max(0, level.current - dt / (HOLD_MS * 0.6));
      setFill(level.current);
      if (level.current >= 1 && holding.current) {
        holding.current = false;
        setHeld(false);
        setDone(true);
        haptic("receive", btn.current);
        onReceived();
        return;
      }
      if (holding.current || level.current > 0) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const start = () => {
    if (disabled || done || holding.current) return;
    holding.current = true;
    downAt.current = performance.now();
    setHint(false);
    setHeld(true);
    run();
  };
  const stop = () => {
    if (!holding.current) return;
    holding.current = false;
    setHeld(false);
    // a tap, not a hold: say how
    if (performance.now() - downAt.current < 280) setHint(true);
    run();
  };

  return (
    <div className={`htr${done ? " is-done" : ""}`}>
      <button
        ref={btn}
        type="button"
        className="htr-place"
        disabled={disabled}
        aria-label={done ? "Received" : "Hold to receive these words"}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          start();
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            start();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === " " || e.key === "Enter") stop();
        }}
        style={{ "--fill": fill } as React.CSSProperties}
      >
        {done ? (
          <span className="htr-print">
            <WalkStamp date={date} size={108} />
          </span>
        ) : (
          <span className="htr-face">
            <StampFace fill={fill} />
          </span>
        )}
      </button>
      <span className="htr-label" aria-live="polite">
        {done ? "I receive this." : hint ? "Keep holding" : "Hold to receive"}
      </span>
      <style jsx>{`
        .htr {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          width: 100%;
        }
        .htr-place {
          display: grid;
          place-items: center;
          width: 108px;
          height: 108px;
          padding: 0;
          border: 0;
          border-radius: 50%;
          background: none;
          cursor: pointer;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
          -webkit-touch-callout: none;
          -webkit-tap-highlight-color: transparent;
        }
        .htr-place:disabled {
          opacity: 0.45;
          cursor: default;
        }
        .htr-place:focus-visible {
          outline: 2px solid var(--ink-60);
          outline-offset: 2px;
        }
        .htr-face {
          display: block;
          width: 100%;
          height: 100%;
          /* the stamp sinks a little under the hand */
          transform: scale(calc(1 - var(--fill) * 0.07));
          transition: transform 90ms ease;
        }
        .htr-print {
          display: block;
          color: ${INK};
          mix-blend-mode: multiply;
          transform: rotate(-7deg);
          animation: htr-press 460ms cubic-bezier(0.2, 0.9, 0.3, 1.15) both;
        }
        @keyframes htr-press {
          0% {
            opacity: 0;
            transform: rotate(-7deg) scale(1.3);
          }
          55% {
            opacity: 1;
            transform: rotate(-7deg) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: rotate(-7deg) scale(1);
          }
        }
        .is-done .htr-place {
          cursor: default;
        }
        .htr-label {
          font-family: var(--font-ui);
          font-size: 15px;
          letter-spacing: 0.01em;
          color: var(--sisi-ink);
          min-height: 1.4em;
        }
        @media (prefers-reduced-motion: reduce) {
          .htr-face {
            transition: none;
          }
          .htr-print {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
