"use client";

import { CATALOG } from "@/lib/shopCatalog";
import { useShop } from "@/lib/shop";
import { WORLDS, type WorldId } from "@/lib/worlds";

/**
 * RouteCard — the home's "where are we going", written on the sky itself:
 *
 *            Next · Bridge & Pond
 *          ━━━━━━━━━━🐾─ ─ ─ ─ ─
 *
 * No card, no numbers: the next place, and a hand-drawn line Sísí's paw
 * walks along as Starlight gathers toward it. The Starlight itself lives
 * in the Map. No days, no streaks. Tapping it opens the Map (Places).
 */

export function RouteCard({ world, onOpen }: { world: WorldId; onOpen: () => void }) {
  const { balance, owned } = useShop();

  const here = WORLDS.find((w) => w.id === world)?.name ?? "Quiet Meadow";
  // the next place not yet opened, in the order of the road
  const next = WORLDS.map((w) => CATALOG.find((i) => i.id === `place:${w.id}`)).find(
    (i) => i && i.place !== world && !owned.has(i.id),
  );
  const progress = next ? Math.min(1, balance / next.price) : 1;
  const ready = !!next && balance >= next.price;
  const pct = `${(progress * 100).toFixed(1)}%`;

  return (
    <button
      type="button"
      className={`route-sky${ready ? " is-ready" : ""}`}
      onClick={onOpen}
      aria-label={next ? `Next, ${next.name}${ready ? ", ready to open" : ""}. Open the Map` : `${here}. Open the Map`}
    >
      <span className="rs-words">
        {next ? (
          <>
            <span className="rs-soft">{ready ? "Ready" : "Next"} · </span>
            <span className="rs-place">{next.name}</span>
          </>
        ) : (
          <span className="rs-place">{here}</span>
        )}
      </span>
      {next && (
        <span className="rs-line" aria-hidden>
          <span className="rs-track" />
          <span className="rs-fill" style={{ width: pct }} />
          <span className="rs-paw" style={{ left: pct }}>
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
          font-size: 16px;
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
          transition: width 800ms ease;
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
          transition: left 800ms ease, color 4s ease;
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
        }
      `}</style>
    </button>
  );
}
