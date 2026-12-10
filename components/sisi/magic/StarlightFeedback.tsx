"use client";

import { useEffect } from "react";
import { onStarlight, type AwardResult } from "@/lib/starlight";
import { markStarlightNew } from "@/lib/starlightNew";
import { haptic } from "@/lib/haptics";

/**
 * StarlightFeedback — earning Starlight says nothing over the scene: one
 * small gold dot appears on Customize (where it's spent, like a
 * notification; JourneyHeader), with one light haptic. Opening Customize
 * clears the dot.
 */
export function StarlightFeedback() {
  useEffect(
    () =>
      onStarlight((r: AwardResult) => {
        if (r.silent || r.duplicate || r.awarded <= 0) return;
        // let the saved paper settle first
        setTimeout(() => {
          markStarlightNew();
          haptic("starlight");
        }, 450);
      }),
    [],
  );
  return null;
}
