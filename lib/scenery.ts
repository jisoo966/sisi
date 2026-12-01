"use client";

import { BASE_GROUND_SPEED } from "@/lib/worldMotion";
import type { WorldId } from "@/lib/worlds";

/**
 * lib/scenery — each place is a longer road with its own landmarks, in order.
 *
 *   SCENERY      per place: how long one loop of the road is (minutes of
 *                walking) and the landmarks along it — a house, a well, a
 *                bench — each at its own minute. Trees and flowers keep
 *                passing at random in between (PassingSprites).
 *   route        where you are on each place's road ("sisi:route"), so the
 *                next walk continues from where the last one stopped.
 *
 * Adding a picture: put a transparent PNG in /public/V2/scenery/<place>/,
 * then add one line to that place's `marks` below. Nothing else changes.
 */

export type Landmark = {
  /** stable name, e.g. "mailbox" */
  id: string;
  /** /V2/scenery/<place>/<id>.png */
  src: string;
  /** image size in px */
  iw: number;
  ih: number;
  /** painted area inside the image (px): [x0, y0, x1, y1]; default = the whole image */
  box?: [number, number, number, number];
  /** minutes of walking into this place's road */
  at: number;
  /** painted height as a fraction of the screen height */
  height: number;
  /** painted bottom, in % of screen height from the walking line
   *  (0 = standing on the path line; negative = lower, in the near grass) */
  base?: number;
  /** "far": on the horizon, slow and faint · "path": by the road, at walking speed */
  depth: "far" | "path";
  opacity?: number;
};

export type Road = { minutes: number; marks: Landmark[] };

/** speed of each depth, × ground */
export const DEPTH_RATIO: Record<Landmark["depth"], number> = { far: 0.16, path: 1 };

export const SCENERY: Record<WorldId, Road> = {
  // 🌾 a small village road: a lone tree, a fence, a little house, a
  //    mailbox, a windmill far away, haystacks, a stone well, a bench…
  "quiet-meadow": { minutes: 7, marks: [] },
  // 🌉 by the water: reeds, a small dock, ducks, a willow, stepping stones…
  "bridge-pond": { minutes: 7, marks: [] },
  // 🦋 deep woods: mushrooms, a tiny door in a stump, a stone lantern…
  "butterfly-forest": { minutes: 7, marks: [] },
} as Record<WorldId, Road>;

/** a stand-in landmark to try the road before the real pictures arrive
 *  (localStorage "sisi:scenery-demo" = "1") */
const DEMO: Landmark[] = [
  { id: "demo-sign", src: "/V2/moments/date-signpost.webp", iw: 512, ih: 473, at: 0.1, height: 0.16, base: -1, depth: "path" },
  { id: "demo-far", src: "/V2/moments/date-signpost.webp", iw: 512, ih: 473, at: 0.05, height: 0.07, base: 4, depth: "far", opacity: 0.5 },
];

export function roadFor(world: WorldId): Road {
  const road = SCENERY[world] ?? { minutes: 7, marks: [] };
  let demo = false;
  try {
    demo = localStorage.getItem("sisi:scenery-demo") === "1";
  } catch {
    // ignore
  }
  return demo ? { ...road, marks: [...road.marks, ...DEMO] } : road;
}

/** the road's loop length in px of ground travel */
export const roadLength = (r: Road) => r.minutes * 60 * BASE_GROUND_SPEED;
/** a landmark's place on the road in px */
export const markAt = (m: Landmark) => m.at * 60 * BASE_GROUND_SPEED;

/* ── where you are on each road ─────────────────────────────────────────── */

const ROUTE = "sisi:route";
let cur: { world: WorldId; saved: number; from: number; savedAt: number } | null = null;

function readRoute(): Record<string, number> {
  try {
    const v = JSON.parse(localStorage.getItem(ROUTE) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

function persist() {
  if (!cur) return;
  const all = readRoute();
  all[cur.world] = Math.round(cur.saved);
  try {
    localStorage.setItem(ROUTE, JSON.stringify(all));
  } catch {
    // ignore
  }
}

/** px walked on this place's road (continues across visits). Call every frame. */
export function routePosition(world: WorldId, groundDistance: number): number {
  if (!cur || cur.world !== world) {
    if (cur) persist();
    cur = { world, saved: readRoute()[world] ?? 0, from: groundDistance, savedAt: Date.now() };
    if (typeof window !== "undefined") window.addEventListener("pagehide", persist, { once: true });
  }
  // fold the distance walked since the last frame into the saved position
  cur.saved += groundDistance - cur.from;
  cur.from = groundDistance;
  if (Date.now() - cur.savedAt > 3000) {
    cur.savedAt = Date.now();
    persist();
  }
  return cur.saved;
}

export function saveRoute(): void {
  persist();
}
