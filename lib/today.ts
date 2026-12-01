"use client";

import { localDate } from "@/lib/starlight";

/**
 * lib/today — what you did with your wish today, and the words you walk with.
 *
 *   today         one small record per day ("sisi:today-v1"): walked with a
 *                 wish, the small step chosen, a postcard kept. Only for the
 *                 quiet checks on the home line — never a count or a streak.
 *   affirmation   the wish in your own words, per Star ("sisi:affirmations").
 *                 Until you change it, it is the wish as you wrote it.
 *
 * Both are backed up with the rest (lib/cloudSave).
 */

const TODAY = "sisi:today-v1";
const AFFIRM = "sisi:affirmations";
export const TODAY_EVENT = "sisi:today-change";

export type Today = {
  date: string;
  /** the wish walked with today */
  starId?: string;
  /** the affirmation was read and kept */
  read?: boolean;
  /** the walk itself happened */
  walked?: boolean;
  /** the small step chosen for today */
  step?: string;
  /** a postcard was kept */
  postcard?: boolean;
};

export function getToday(): Today {
  const date = localDate();
  try {
    const v = JSON.parse(localStorage.getItem(TODAY) ?? "null") as Today | null;
    if (v && v.date === date) return v;
  } catch {
    // ignore
  }
  return { date };
}

export function markToday(patch: Omit<Partial<Today>, "date">): Today {
  const next = { ...getToday(), ...patch };
  try {
    localStorage.setItem(TODAY, JSON.stringify(next));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(TODAY_EVENT));
  return next;
}

function readAffirmations(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(AFFIRM) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

/** the words you walk with for this wish (the wish itself until you change them) */
export function affirmationFor(star: { id: string; wish: string }): string {
  return readAffirmations()[star.id]?.trim() || star.wish.trim();
}

export function setAffirmation(starId: string, text: string): void {
  const all = readAffirmations();
  const t = text.trim();
  if (t) all[starId] = t;
  else delete all[starId];
  try {
    localStorage.setItem(AFFIRM, JSON.stringify(all));
  } catch {
    // ignore
  }
}

/** a sentence ends once: "I live by the sea" → "I live by the sea." */
export function asSentence(s: string): string {
  const t = s.trim();
  return /[.!?。…]$/.test(t) ? t : `${t}.`;
}
