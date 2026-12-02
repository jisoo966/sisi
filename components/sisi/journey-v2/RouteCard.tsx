"use client";

import { useEffect, useState } from "react";
import { IconPaws, StarGlyph } from "@/components/ds";
import { walkedMinutes } from "@/lib/scenery";
import { CATALOG } from "@/lib/shopCatalog";
import { useShop } from "@/lib/shop";
import { WORLDS, type WorldId } from "@/lib/worlds";

/**
 * RouteCard — the home's "where are we going": from the place you walk in
 * to the next place, how much you have walked together, and the Starlight
 * gathered on the way (it opens the next place on the Map).
 *
 *   Quiet Meadow  ───────🐾────  Bridge & Pond
 *   12 min walked together                 ✦ 9
 *
 * No days, no streaks: only the way you have come. Tapping it opens the Map.
 */

function walkedLine(min: number): string {
  if (min < 1) return "Our first steps together";
  if (min < 60) return `${Math.floor(min)} min walked together`;
  const h = Math.floor(min / 60);
  const m = Math.floor(min % 60);
  return `${h} h${m ? ` ${m} min` : ""} walked together`;
}

export function RouteCard({ world, onOpen }: { world: WorldId; onOpen: () => void }) {
  const { balance, owned } = useShop();
  const [min, setMin] = useState(0);

  useEffect(() => {
    const tick = () => setMin(walkedMinutes());
    tick();
    const t = setInterval(tick, 3000);
    return () => clearInterval(t);
  }, []);

  const here = WORLDS.find((w) => w.id === world)?.name ?? "Quiet Meadow";
  // the next place not yet opened, in the order of the road
  const next = WORLDS.map((w) => CATALOG.find((i) => i.id === `place:${w.id}`)).find(
    (i) => i && i.place !== world && !owned.has(i.id),
  );
  const progress = next ? Math.min(1, balance / next.price) : 1;
  const ready = !!next && balance >= next.price;

  return (
    <button type="button" className="route-card" onClick={onOpen} aria-label={`${here}${next ? ` to ${next.name}` : ""}. ${walkedLine(min)}. ${balance} Starlight. Open the Map`}>
      <span className="rc-row">
        <span className="rc-here">{here}</span>
        {next && <span className="rc-next">{next.name}</span>}
      </span>
      {next && (
        <span className="rc-track" aria-hidden>
          <span className="rc-fill" style={{ width: `${progress * 100}%` }} />
          <span className="rc-paw" style={{ left: `${progress * 100}%` }}>
            <IconPaws size={12} />
          </span>
        </span>
      )}
      <span className="rc-row rc-meta">
        <span>{ready ? `${next!.name} is ready to open` : walkedLine(min)}</span>
        <span className="rc-light">
          <StarGlyph size={14} />
          {balance}
        </span>
      </span>
      <style jsx>{`
        .route-card {
          position: absolute;
          top: var(--header-top);
          left: 50%;
          transform: translateX(-50%);
          width: min(calc(100% - 2 * max(var(--stage-padding), var(--safe-left)) - 72px), 300px);
          z-index: 12;
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 9px 14px 8px;
          border: 0;
          border-radius: 16px;
          background: rgba(245, 239, 228, 0.9);
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
          color: var(--sisi-ink);
          font-family: var(--font-editorial);
          text-align: left;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }
        .route-card:active {
          transform: translateX(-50%) scale(0.98);
        }
        .rc-row {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 8px;
          font-size: 14px;
          line-height: 1.2;
          white-space: nowrap;
        }
        .rc-next {
          color: var(--ink-60);
        }
        .rc-track {
          position: relative;
          display: block;
          height: 4px;
          margin: 3px 0 2px;
          border-radius: 4px;
          background: rgba(0, 0, 0, 0.08);
        }
        .rc-fill {
          position: absolute;
          inset: 0 auto 0 0;
          border-radius: 4px;
          background: var(--sisi-gold);
          transition: width 600ms ease;
        }
        .rc-paw {
          position: absolute;
          top: 50%;
          width: 20px;
          height: 20px;
          margin: -10px 0 0 -10px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: #fbf7ee;
          border: 1.5px solid var(--sisi-gold);
          color: var(--sisi-ink);
          transition: left 600ms ease;
        }
        .rc-meta {
          font-family: var(--font-ui);
          font-size: 12px;
          color: var(--ink-60);
        }
        .rc-light {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          color: var(--sisi-ink);
          font-weight: 500;
        }
      `}</style>
    </button>
  );
}
