"use client";

import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";

/**
 * HoldToReceive — the words are received by holding Sísí's paw a moment.
 *
 *        🐾          press and hold: crayon ink rises in the paw (~0.9 s)
 *   Hold to receive   let go early: the ink drains back, nothing happens
 *
 * When the paw is full: one light vibration (Android; elsewhere the paw
 * settles) and onReceived() — the paper leaves its stamp, then the walk.
 * A short tap only says how ("Keep holding the paw"). Space / Enter hold too.
 * No countdown, no numbers, no celebration.
 */

const HOLD_MS = 900;

/** Sísí's paw, the same one that walks the home's line */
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

export function HoldToReceive({ disabled, onReceived }: { disabled?: boolean; onReceived: () => void }) {
  const [fill, setFill] = useState(0); // 0 → 1
  const [hint, setHint] = useState(false);
  const [done, setDone] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const raf = useRef(0);
  const holding = useRef(false);
  const downAt = useRef(0);
  const level = useRef(0);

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
    run();
  };
  const stop = () => {
    if (!holding.current) return;
    holding.current = false;
    // a tap, not a hold: say how
    if (performance.now() - downAt.current < 280) setHint(true);
    run();
  };

  return (
    <div className={`htr${done ? " is-done" : ""}`}>
      <button
        ref={btn}
        type="button"
        className="htr-paw"
        disabled={disabled}
        aria-label="Hold to receive these words"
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
        <svg viewBox="0 0 24 24" width="50" height="50" aria-hidden>
          <defs>
            {/* a crayon's grain on the ink */}
            <filter id="htr-crayon" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="4" />
              <feDisplacementMap in="SourceGraphic" scale="0.9" />
            </filter>
            <clipPath id="htr-rise">
              <rect x="0" y={24 - 24 * fill} width="24" height={24 * fill} />
            </clipPath>
          </defs>
          {/* the paw, drawn lightly */}
          <g className="htr-outline">
            <PawShape />
          </g>
          {/* the ink rising from the pads up */}
          <g className="htr-ink" clipPath="url(#htr-rise)" filter="url(#htr-crayon)">
            <PawShape />
          </g>
        </svg>
      </button>
      <span className="htr-label" aria-live="polite">
        {hint ? "Keep holding the paw" : "Hold to receive"}
      </span>
      <style jsx>{`
        .htr {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }
        .htr-paw {
          display: grid;
          place-items: center;
          width: 76px;
          height: 76px;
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
          /* pressed in a little as the ink rises */
          transform: scale(calc(1 - var(--fill) * 0.06));
          transition: transform 120ms ease;
        }
        .htr-paw:disabled {
          opacity: 0.4;
          cursor: default;
        }
        .htr-paw:focus-visible {
          outline: 2px solid var(--ink-60);
          outline-offset: 2px;
        }
        .htr-outline {
          fill: none;
          stroke: var(--sisi-ink);
          stroke-width: 0.8;
          opacity: 0.55;
        }
        .htr-ink {
          fill: var(--sisi-ink);
        }
        .is-done .htr-paw {
          transform: scale(1);
          transition: transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .htr-label {
          font-family: var(--font-editorial);
          font-size: var(--text-body);
          color: var(--ink-60);
          min-height: 1.4em;
        }
        @media (prefers-reduced-motion: reduce) {
          .htr-paw {
            transform: none;
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}
