"use client";

import { useEffect, useState } from "react";
import { localDate } from "@/lib/starlight";

/**
 * lib/smallStep — the one small step you chose for each wish.
 *
 * Not a task list: Sísí keeps what you said you'd like to try, and when you
 * come back she asks once how it went. "Not yet" changes nothing. "I tried
 * it" is kept on the wish (and Starlight), and the step is then done — it
 * comes back the next day only if you chose "Do this again tomorrow".
 * No counts, no streaks, no missed days.
 */

export type SmallStep = {
  text: string;
  /** when it was chosen (ISO) */
  since: string;
  /** the last day you said you tried it (YYYY-MM-DD, your own day) */
  triedOn?: string;
  /** tried, and not chosen to do again: kept as done (a new step can be chosen) */
  done?: boolean;
};

const KEY = "sisi:small-steps";
const EVENT = "sisi:small-steps-change";

function readAll(): Record<string, SmallStep> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, SmallStep>;
  } catch {
    return {};
  }
}
function writeAll(all: Record<string, SmallStep>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(EVENT));
}

export function stepFor(starId: string): SmallStep | null {
  if (typeof window === "undefined") return null;
  return readAll()[starId] ?? null;
}

export function chooseStepFor(starId: string, text: string) {
  const all = readAll();
  all[starId] = { text: text.trim(), since: new Date().toISOString() };
  writeAll(all);
}

export function markStepTried(starId: string) {
  const all = readAll();
  if (!all[starId]) return;
  all[starId] = { ...all[starId], triedOn: localDate() };
  writeAll(all);
}

/** after trying it: again tomorrow, or done */
export function settleStep(starId: string, again: boolean) {
  const all = readAll();
  if (!all[starId]) return;
  all[starId] = { ...all[starId], done: !again };
  writeAll(all);
}

export const triedToday = (s: SmallStep | null) => !!s && s.triedOn === localDate();
/** a step still waiting to be tried (not done) */
export const activeStep = (s: SmallStep | null) => (s && !s.done ? s : null);

/** the step for this wish, kept current */
export function useSmallStep(starId: string | null | undefined): SmallStep | null {
  const [step, setStep] = useState<SmallStep | null>(null);
  useEffect(() => {
    const read = () => setStep(starId ? stepFor(starId) : null);
    read();
    window.addEventListener(EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, [starId]);
  return step;
}
