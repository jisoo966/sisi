"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { StarGlyph } from "@/components/ds";
import { onStarlight, type AwardResult } from "@/lib/starlight";
import { haptic } from "@/lib/haptics";

/**
 * StarlightFeedback — a small, quiet "+1 Starlight" after a qualifying
 * activity, high in the sky just under the route line (clear of Sísí's
 * words below):
 *
 *            Next · Lavender Field
 *          ━━━━━━━━━━🐾─ ─ ─ ─ ─
 *              ( ★ +1 Starlight )
 *
 * The same gold star as the Map (Customize). It springs up once, glints,
 * and floats away. When today's light is already full: "Today’s Starlight
 * is full". No numbers beyond the one earned, no confetti.
 */

const EASE = [0.22, 1, 0.36, 1] as const;

export function StarlightFeedback() {
  const [gain, setGain] = useState<{ id: number; n: number } | null>(null);
  const seq = useRef(0);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    return onStarlight((r: AwardResult) => {
      if (r.silent || r.duplicate) return;
      if (r.awarded <= 0 && !r.capped) return;
      const id = ++seq.current;
      // let the saved paper settle first
      setTimeout(() => setGain({ id, n: Math.max(0, r.awarded) }), 450);
      if (r.awarded > 0) setTimeout(() => haptic("starlight"), 450 + (reduced.current ? 100 : 260));
      setTimeout(() => setGain((g) => (g && g.id === id ? null : g)), 450 + 2800);
    });
  }, []);

  if (typeof document === "undefined") return null;
  const root = document.getElementById("sisi-overlay-root") ?? document.body;
  const still = reduced.current;
  const words = (g: { n: number }) => (g.n > 0 ? `+${g.n} Starlight` : "Today’s Starlight is full");
  return (
    <>
      {createPortal(
        <AnimatePresence>
          {gain && (
            <motion.div
              key={gain.id}
              className="sl-gain"
              role="status"
              aria-label={words(gain)}
              initial={{ opacity: 0, y: 6, scale: still ? 1 : 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.5, ease: EASE } }}
              transition={still ? { duration: 0.2 } : { type: "spring", stiffness: 420, damping: 20, mass: 0.7 }}
            >
              <motion.span
                className="sl-star"
                aria-hidden
                initial={{ rotate: still ? 0 : -30 }}
                animate={{ rotate: 0, filter: still ? "brightness(1)" : ["brightness(1)", "brightness(1.5)", "brightness(1)"] }}
                transition={{ delay: still ? 0 : 0.15, duration: 0.7, ease: EASE }}
              >
                <StarGlyph size={16} />
              </motion.span>
              <span>{words(gain)}</span>
            </motion.div>
          )}
        </AnimatePresence>,
        root,
      )}
      <style jsx global>{`
        .sl-gain {
          position: fixed; z-index: var(--z-toast); left: 0; right: 0; margin: 0 auto; width: max-content;
          /* just under the route line, clear of Sísí's words */
          top: calc(max(calc(env(safe-area-inset-top, 0px) + 12px), 44px) + 54px);
          display: flex; align-items: center; gap: 7px; white-space: nowrap; pointer-events: none;
          padding: 6px 14px 6px 11px; border-radius: 999px;
          background: rgba(16, 45, 50, 0.42); color: var(--sisi-paper);
          font-family: var(--font-ui); font-size: 14px; font-weight: 500; letter-spacing: 0.01em;
          box-shadow: 0 0 14px rgba(241, 196, 94, 0.22);
          -webkit-backdrop-filter: blur(2px); backdrop-filter: blur(2px);
        }
        .sl-star { display: inline-grid; place-items: center; }
      `}</style>
    </>
  );
}
