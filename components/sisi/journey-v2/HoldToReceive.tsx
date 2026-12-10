"use client";

import { useEffect, useRef, useState } from "react";
import { IconPaws } from "@/components/ds";
import { SisiChatCharacter } from "@/components/sisi/journey-v2/SisiChatCharacter";
import { haptic } from "@/lib/haptics";

/**
 * HoldToReceive — the words sit on a little paper; Sísí peeks over its top
 * edge, paws on the paper. Below the words, today's stamp place.
 *
 *                 (Sísí, paws on the edge)
 *        ┌───────────────────────────────┐
 *        │   I am loved, and I love freely. │
 *        │              ◌                 │   press and hold the paw:
 *        │        Hold to receive         │   Sísí closes her eyes, ink
 *        └───────────────────────────────┘   rises in the paw (~0.9 s)
 *
 * When full: one light vibration (Android; elsewhere the paper settles), a
 * rubber stamp lands in the slot — "walked with sísí", today's date and the
 * same paws the Star's calendar keeps for a day walked — and onReceived().
 * Let go early: the ink drains back. A short tap says how. Space / Enter too.
 * No countdown, no numbers, no celebration.
 */

const HOLD_MS = 900;

/** Sísí's single paw (the one that walks the home's line) */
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

const today = () => new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }).toLowerCase();

/**
 * The rubber stamp: a double ring, words around it, the calendar's paws in
 * the middle — inked unevenly (grain where the rubber didn't quite touch,
 * a soft bleed at the edges), pressed a little crooked.
 */
export function WalkStamp({ date, size = 96 }: { date: string; size?: number }) {
  return (
    <svg className="walk-stamp" viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <defs>
        <filter id="ws-ink" x="-5%" y="-5%" width="110%" height="110%">
          {/* rough rubber edges */}
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="7" result="edge" />
          <feDisplacementMap in="SourceGraphic" in2="edge" scale="1.2" result="rough" />
          {/* where the ink didn't take: fine speckle, a few larger gaps */}
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="3" seed="3" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.3 2.05" result="take" />
          <feComposite in="rough" in2="take" operator="in" />
        </filter>
        <path id="ws-top" d="M 19 50 A 31 31 0 0 1 81 50" />
        <path id="ws-bottom" d="M 22 54 A 28 28 0 0 0 78 54" />
      </defs>
      <g filter="url(#ws-ink)" fill="currentColor" stroke="currentColor">
        <circle cx="50" cy="50" r="45" fill="none" strokeWidth="3.4" />
        <circle cx="50" cy="50" r="39.5" fill="none" strokeWidth="1.1" />
        <text fontSize="9.4" letterSpacing="1.3" stroke="none" fontFamily="var(--font-editorial)">
          <textPath href="#ws-top" startOffset="50%" textAnchor="middle">
            walked with sísí
          </textPath>
        </text>
        <text fontSize="9" letterSpacing="1.2" stroke="none" fontFamily="var(--font-editorial)">
          <textPath href="#ws-bottom" startOffset="50%" textAnchor="middle">
            {date}
          </textPath>
        </text>
        <g transform="translate(30 30)" stroke="none">
          <IconPaws size={40} />
        </g>
      </g>
    </svg>
  );
}

export function HoldToReceive({
  disabled,
  onReceived,
  children,
}: {
  disabled?: boolean;
  onReceived: () => void;
  /** the words, written on the paper */
  children: React.ReactNode;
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
  const [date] = useState(today);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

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
    <div className={`htr${done ? " is-done" : ""}${held ? " is-held" : ""}`}>
      <div className="htr-sisi" aria-hidden>
        {/* paws on the paper's edge; eyes closed while you hold */}
        <SisiChatCharacter expression={held ? "comfort" : "listening"} />
      </div>
      <div className="htr-paper ds-paper ds-deckle" style={{ "--fill": fill } as React.CSSProperties}>
        <div className="htr-words">{children}</div>
        <button
          ref={btn}
          type="button"
          className="htr-place"
          disabled={disabled}
          aria-label={done ? `Received, ${date}` : "Hold to receive these words"}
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
        >
          {done ? (
            <span className="htr-stamp">
              <WalkStamp date={date} size={104} />
            </span>
          ) : (
            <span className="htr-slot">
              {/* today's place on the paper: a faint ring, the paw drawn lightly, ink rising */}
              <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden>
                <defs>
                  <clipPath id="htr-rise">
                    <rect x="0" y={24 - 24 * fill} width="24" height={24 * fill} />
                  </clipPath>
                </defs>
                <g className="htr-faint">
                  <PawShape />
                </g>
                <g className="htr-ink" clipPath="url(#htr-rise)">
                  <PawShape />
                </g>
              </svg>
            </span>
          )}
        </button>
        <span className="htr-label" aria-live="polite">
          {done ? "Kept on today’s page" : hint ? "Keep holding the paw" : "Hold to receive"}
        </span>
      </div>
      <style jsx>{`
        .htr {
          position: relative;
          width: 100%;
          padding-top: 62px; /* room for Sísí above the paper */
        }
        .htr-sisi {
          position: absolute;
          left: 50%;
          top: 62px;
          width: 0;
          height: 0;
          z-index: 2;
          pointer-events: none;
        }
        .htr-sisi :global(.scc-stage) {
          width: 112px;
        }
        .htr-paper {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 30px 18px 14px;
          box-shadow: 0 1px 2px rgba(61, 46, 37, 0.12), 0 8px 20px rgba(61, 46, 37, 0.1);
          /* a little crooked; gives a touch under the hand as the ink rises */
          transform: rotate(-0.8deg) translateY(calc(var(--fill) * 1.5px));
          transition: transform 120ms ease;
        }
        .htr-words {
          width: 100%;
        }
        .htr-place {
          position: relative;
          display: grid;
          place-items: center;
          width: 104px;
          height: 104px;
          margin-top: 6px;
          padding: 0;
          border: 0;
          background: none;
          cursor: pointer;
          color: var(--sisi-ink);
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
          border-radius: 50%;
        }
        .htr-slot {
          display: grid;
          place-items: center;
          width: 78px;
          height: 78px;
          border-radius: 50%;
          border: 1.5px dashed rgba(61, 46, 37, 0.22);
          transform: scale(calc(1 - var(--fill) * 0.05));
        }
        .htr-faint {
          fill: none;
          stroke: var(--sisi-ink);
          stroke-width: 0.8;
          opacity: 0.45;
        }
        .htr-ink {
          fill: #9e4a42; /* the stamp's ink */
        }
        .htr-stamp {
          display: block;
          color: #9e4a42;
          opacity: 0.95;
          mix-blend-mode: multiply;
          transform: rotate(-9deg);
          animation: htr-press 460ms cubic-bezier(0.2, 0.9, 0.3, 1.15) both;
        }
        @keyframes htr-press {
          0% {
            opacity: 0;
            transform: rotate(-9deg) scale(1.35);
          }
          55% {
            opacity: 0.95;
            transform: rotate(-9deg) scale(0.95);
          }
          100% {
            opacity: 0.95;
            transform: rotate(-9deg) scale(1);
          }
        }
        .is-done .htr-paper {
          transform: rotate(-0.8deg);
          transition: transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .is-done .htr-place {
          cursor: default;
        }
        .htr-label {
          font-family: var(--font-editorial);
          font-size: var(--text-body);
          color: var(--ink-60);
          min-height: 1.4em;
        }
        @media (prefers-reduced-motion: reduce) {
          .htr-paper,
          .is-done .htr-paper {
            transform: none;
            transition: none;
          }
          .htr-stamp {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
