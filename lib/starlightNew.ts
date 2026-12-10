"use client";

import { useEffect, useState } from "react";

/**
 * lib/starlightNew — "new Starlight since you last looked at the Map".
 *
 * Earning Starlight leaves one small gold dot on Customize (like a
 * notification), nothing over the scene. Opening Customize clears it.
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
