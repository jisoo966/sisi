"use client";

import { useEffect, useState } from "react";

/**
 * lib/starlightNew — "new Starlight since you last looked at the Map".
 *
 * Earning Starlight leaves one small gold dot on Customize (like a
 * notification), nothing over the scene. Opening Customize clears it, and
 * the Map then shows what changed: the Starlight counts up from what it was
 * when last opened, and a category with something new you can now afford
 * carries the same small dot.
 */

const KEY = "sisi:starlight-new";
const EVENT = "sisi:starlight-new";

export function markStarlightNew() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(EVENT));
}

export function clearStarlightNew() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useStarlightNew(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const read = () => {
      try {
        setOn(localStorage.getItem(KEY) === "1");
      } catch {
        setOn(false);
      }
    };
    read();
    window.addEventListener(EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return on;
}

/* ── what the Map shows when it opens ──────────────────────────────── */

const SEEN_BALANCE = "sisi:starlight-seen-balance";
const SEEN_AFFORD = "sisi:afford-seen";

/** the Starlight there was when the Map was last open (0 if never) */
export function seenBalance(): number {
  try {
    const n = Number(localStorage.getItem(SEEN_BALANCE));
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}
export function setSeenBalance(n: number) {
  try {
    localStorage.setItem(SEEN_BALANCE, String(Math.max(0, Math.round(n))));
  } catch {
    // ignore
  }
}

/** items there is enough Starlight for now (not owned, usable in a place you
 *  have; places themselves are reached by walking, not bought) */
export function affordable<T extends { id: string; kind: string; price: number; places?: string[] }>(catalog: T[], balance: number, owned: Set<string>): T[] {
  const has = (p: string) => p === "quiet-meadow" || owned.has(`place:${p}`);
  return catalog.filter((i) => i.kind !== "place" && i.price > 0 && i.price <= balance && !owned.has(i.id) && (!i.places || i.places.some(has)));
}

/** of those, the ones not yet seen in the Map */
export function newlyAffordable<T extends { id: string; kind: string; price: number; places?: string[] }>(catalog: T[], balance: number, owned: Set<string>): T[] {
  let seen: string[] = [];
  try {
    seen = JSON.parse(localStorage.getItem(SEEN_AFFORD) ?? "[]");
  } catch {
    // ignore
  }
  return affordable(catalog, balance, owned).filter((i) => !seen.includes(i.id));
}
export function markAffordableSeen(ids: string[]) {
  try {
    const seen: string[] = JSON.parse(localStorage.getItem(SEEN_AFFORD) ?? "[]");
    localStorage.setItem(SEEN_AFFORD, JSON.stringify(Array.from(new Set([...seen, ...ids]))));
  } catch {
    // ignore
  }
}
