"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { worldClock } from "@/lib/worldMotion";
import { DEPTH_RATIO, markAt, roadFor, roadLength, routePosition, saveRoute, type Landmark, type Road } from "@/lib/scenery";
import type { WorldId } from "@/lib/worlds";

/**
 * Landmarks — the fixed sights along a place's road (lib/scenery), passing
 * in order while Sísí walks. One layer per depth: "far" on the horizon,
 * "path" beside the road. Position comes from the road itself (where you are
 * on it, remembered between visits), so a house is always after the fence
 * and before the well — and tomorrow's walk starts where today's stopped.
 */
export function Landmarks({
  world,
  depth,
  filter,
  zIndex = 1,
}: {
  world: WorldId;
  depth: Landmark["depth"];
  filter?: string;
  zIndex?: number;
}) {
  // read after mount (the demo switch lives in localStorage)
  const [road, setRoad] = useState<Road>({ minutes: 7, marks: [] });
  useEffect(() => setRoad(roadFor(world)), [world]);
  const marks = useMemo(() => road.marks.filter((m) => m.depth === depth), [road, depth]);
  const rootRef = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<string, HTMLDivElement>());

  useEffect(() => {
    if (!marks.length) return;
    const L = roadLength(road);
    const r = DEPTH_RATIO[depth];
    const unsub = worldClock().subscribe((f) => {
      const W = rootRef.current?.offsetWidth || window.innerWidth;
      const pos = routePosition(world, f.groundDistance);
      for (const m of marks) {
        const el = els.current.get(m.id);
        if (!el) continue;
        // px of road since this landmark came in at the right edge
        const d = (((pos - markAt(m)) % L) + L) % L;
        const x = W - d * r;
        const w = el.offsetWidth || W;
        const on = x < W + 2 && x > -w - 2;
        el.style.visibility = on ? "visible" : "hidden";
        if (on) el.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      }
    });
    return () => {
      unsub();
      saveRoute();
    };
  }, [marks, road, depth, world]);

  if (!marks.length) return null;
  return (
    <div ref={rootRef} className="landmarks" style={{ zIndex }} aria-hidden>
      {marks.map((m) => {
        const [x0, y0, x1, y1] = m.box ?? [0, 0, m.iw, m.ih];
        const bw = x1 - x0;
        const bh = y1 - y0;
        return (
          <div
            key={m.id}
            ref={(el) => {
              if (el) els.current.set(m.id, el);
              else els.current.delete(m.id);
            }}
            className="lm-item"
            style={{
              bottom: `calc(var(--walking-baseline) + ${(m.base ?? 0).toFixed(2)}%)`,
              height: `${(m.height * 100).toFixed(2)}%`,
              aspectRatio: `${bw} / ${bh}`,
              opacity: m.opacity ?? 1,
              filter: [m.filter, filter].filter(Boolean).join(" ") || undefined,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={m.src}
              alt=""
              draggable={false}
              style={{
                left: `${(-x0 / bw) * 100}%`,
                top: `${(-y0 / bh) * 100}%`,
                width: `${(m.iw / bw) * 100}%`,
                height: `${(m.ih / bh) * 100}%`,
              }}
            />
          </div>
        );
      })}
      <style jsx global>{`
        .landmarks { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
        .lm-item { position: absolute; left: 0; overflow: hidden; visibility: hidden; will-change: transform; }
        .lm-item img { position: absolute; max-width: none; display: block; user-select: none; -webkit-user-drag: none; }
      `}</style>
    </div>
  );
}
