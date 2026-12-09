"use client";

import { walkedMinutes } from "@/lib/scenery";
import { WORLDS, type WorldId } from "@/lib/worlds";

/**
 * lib/journeyRoute — where the walk is going next.
 *
 * Places are reached by walking together, not bought: each lies a stretch
 * further along the road (minutes walked together). Arriving opens it (a
 * grant, kept forever). Starlight is for what you bring into a place —
 * trees, flowers, little lives.
 *
 * Each stretch starts where the last one ended ("sisi:way"), so the line
 * always moves from the moment a place opens — however it was opened.
 * When every place is open, the way goes on toward the place being made
 * (UPCOMING); the line waits just short of the end until it is ready.
 */

/** minutes of walking from one place to the next */
export const STRETCH = 30;
export const UPCOMING = { name: "Lavender Field", stretch: 60 };

/** what Sísí says when you arrive */
export const ARRIVAL_LINE: Partial<Record<WorldId, string>> = {
  "bridge-pond": "Look, we have come all the way to the pond.",
  "butterfly-forest": "Look, we have come all the way to the forest.",
};

/** her first words in the new place, once you walk in */
export const WALK_IN_LINE: Partial<Record<WorldId, string>> = {
  "bridge-pond": "Oh, water. Let’s cross slowly.",
  "butterfly-forest": "Listen. The leaves are talking.",
};

export type Route = {
  /** the place ahead (null: the one being made) */
  place: WorldId | null;
  name: string;
  /** 0 → 1 along this stretch */
  progress: number;
  /** reached and not yet opened */
  arrived: boolean;
};

const WAY = "sisi:way";
type Way = { target: string; from: number };

function readWay(): Way | null {
  try {
    const v = JSON.parse(localStorage.getItem(WAY) ?? "null");
    return v && typeof v.target === "string" && typeof v.from === "number" ? v : null;
  } catch {
    return null;
  }
}

export function routeAhead(owned: Set<string>, walked = walkedMinutes()): Route {
  const ahead = WORLDS.find((w) => w.id !== "quiet-meadow" && !owned.has(`place:${w.id}`));
  const target = ahead?.id ?? "upcoming";
  let way = readWay();
  if (!way || way.target !== target) {
    // a new stretch: from the very start for the first place, otherwise from here
    const first = target === WORLDS[1]?.id && !way;
    way = { target, from: first ? 0 : walked };
    try {
      localStorage.setItem(WAY, JSON.stringify(way));
    } catch {
      // ignore
    }
  }
  const length = ahead ? STRETCH : UPCOMING.stretch;
  const raw = Math.max(0, (walked - way.from) / length);
  if (!ahead) return { place: null, name: UPCOMING.name, progress: Math.min(0.96, raw), arrived: false };
  return { place: ahead.id, name: ahead.name, progress: Math.min(1, raw), arrived: raw >= 1 };
}
