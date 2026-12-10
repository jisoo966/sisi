"use client";

import { useEffect, useRef, useState } from "react";
import { grantItem, useShop } from "@/lib/shop";
import { routeAhead, type Route } from "@/lib/journeyRoute";
import { routePosition, saveRoute } from "@/lib/scenery";
import { worldClock } from "@/lib/worldMotion";
import { WORLDS, type WorldId } from "@/lib/worlds";

/** fired once when a walk reaches a new place (detail: { place }) */
export const ARRIVED_EVENT = "sisi:arrived";

/**
 * RouteCard — the home's "where are we going", written on the sky itself:
 *
 *            Next · Bridge & Pond
 *          ━━━━━━━━━━🐾─ ─ ─ ─ ─
 *
 * The next place, and a hand-drawn line Sísí's paw walks along as she
 * walks (lib/journeyRoute). Reaching the end opens the place (kept
 * forever) and Sísí says so. No numbers, no days, no streaks.
 * Tapping it opens Customize.
 */

export function RouteCard({ world, onOpen }: { world: WorldId; onOpen: () => void }) {
  const { owned } = useShop();
  const [way, setWay] = useState<Route | null>(null);
  const [moving, setMoving] = useState(false);
  const opening = useRef<string | null>(null);

  // count the walk in every place (the landmarks count it too, where a road has them);
  // while Sísí walks, the paw steps (a stretch is long: the line alone moves too slowly to see)
  useEffect(() => {
    let last = -1;
    let movedAt = 0;
    const unsub = worldClock().subscribe((f) => {
      routePosition(world, f.groundDistance);
      if (f.groundDistance !== last) {
        last = f.groundDistance;
        movedAt = performance.now();
      }
    });
    const t = setInterval(() => setMoving(performance.now() - movedAt < 500), 300);
    return () => {
      unsub();
      clearInterval(t);
      saveRoute();
    };
  }, [world]);

  useEffect(() => {
    const tick = () => {
      const r = routeAhead(owned);
      setWay(r);
      if (r.arrived && r.place && opening.current !== r.place) {
        const place = r.place;
        opening.current = place;
        grantItem(`place:${place}`)
          .then(() => window.dispatchEvent(new CustomEvent(ARRIVED_EVENT, { detail: { place } })))
          .catch(() => (opening.current = null));
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [owned]);

  const here = WORLDS.find((w) => w.id === world)?.name ?? "Quiet Meadow";
  const nextName = way?.name ?? "";
  const pct = `${((way?.progress ?? 0) * 100).toFixed(2)}%`;
  const ready = !!way?.arrived;

  return (
    <button
      type="button"
      className={`route-sky${ready ? " is-ready" : ""}`}
      onClick={onOpen}
      aria-label={`${here}. Next, ${nextName}. Customize`}
    >
      <span className="rs-words">
        <span className="rs-soft">{ready ? "Here" : "Next"} · </span>
        <span className="rs-place">{nextName}</span>
      </span>
      {way && (
        <span className="rs-line" key={way.name} aria-hidden>
          <span className="rs-track" />
          <span className="rs-fill" style={{ width: pct }} />
          <span className={`rs-paw${moving && !ready ? " is-moving" : ""}`} style={{ left: pct }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
              <ellipse cx="12" cy="15.6" rx="5.2" ry="4.4" />
              <circle cx="5.4" cy="9.6" r="2.3" />
              <circle cx="9.5" cy="5.8" r="2.3" />
              <circle cx="14.5" cy="5.8" r="2.3" />
              <circle cx="18.6" cy="9.6" r="2.3" />
            </svg>
          </span>
        </span>
      )}
      <style jsx>{`
        .route-sky {
          position: absolute;
          top: var(--header-top);
          left: 50%;
          transform: translateX(-50%);
          width: 168px;
          min-height: 44px;
          z-index: 12;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 3px;
          padding: 6px 0 4px;
          border: 0;
          background: none;
          color: var(--on-sky);
          font-family: var(--font-editorial);
          cursor: pointer;
          transition: color 4s ease;
          -webkit-tap-highlight-color: transparent;
        }
        .route-sky:active {
          transform: translateX(-50%) scale(0.97);
        }
        .rs-words {
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 14px;
          line-height: 1.2;
          text-shadow: 0 1px 8px rgba(0, 20, 60, 0.18);
        }
        .rs-soft {
          font-weight: 400;
          opacity: 0.9;
        }
        .rs-place {
          font-weight: 500;
          /* the serif loads one weight: a hair of outline gives the name its weight */
          -webkit-text-stroke: 0.5px currentColor;
        }
        /* a hand-drawn line (the same pen as the sketch boxes) */
        .rs-line {
          position: relative;
          display: block;
          width: 152px;
          height: 11px;
        }
        .rs-track,
        .rs-fill {
          position: absolute;
          inset: 0 auto 0 0;
          -webkit-mask: url("/assets/ui/sketch-line-bold-ink.svg") left center / 152px 100% no-repeat;
          mask: url("/assets/ui/sketch-line-bold-ink.svg") left center / 152px 100% no-repeat;
        }
        .rs-track {
          right: 0;
          background: currentColor;
          opacity: 0.42;
        }
        .rs-fill {
          background: currentColor;
          filter: drop-shadow(0 0 2px rgba(255, 255, 255, 0.35));
          transition: width 1000ms linear;
        }
        .rs-paw {
          position: absolute;
          top: 50%;
          display: grid;
          place-items: center;
          width: 22px;
          height: 22px;
          margin: -12px 0 0 -11px;
          color: var(--on-sky);
          filter: drop-shadow(0 1px 3px rgba(0, 20, 60, 0.25));
          transition: left 1000ms linear, color 4s ease;
        }
        /* stepping along while she walks */
        .rs-paw svg {
          transform-origin: 50% 80%;
        }
        .rs-paw.is-moving svg {
          animation: rs-step 0.84s ease-in-out infinite;
        }
        @keyframes rs-step {
          0%,
          100% {
            transform: translateY(0) rotate(-10deg);
          }
          25% {
            transform: translateY(-3px) rotate(0deg);
          }
          50% {
            transform: translateY(0) rotate(10deg);
          }
          75% {
            transform: translateY(-3px) rotate(0deg);
          }
        }
        .is-ready .rs-paw {
          color: #f6dc8c;
          filter: drop-shadow(0 0 5px rgba(246, 220, 140, 0.9));
        }
        @media (prefers-reduced-motion: reduce) {
          .rs-fill,
          .rs-paw {
            transition: none;
          }
          .rs-paw.is-moving svg {
            animation: none;
          }
        }
      `}</style>
    </button>
  );
}
