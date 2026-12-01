"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { FocusPaper } from "@/components/ds";
import type { Star } from "@/lib/myStars";
import { affirmationFor } from "@/lib/today";

/**
 * WalkWithItPaper — the two papers of "Walk with it" (the home's one action).
 *
 *   affirm   ① read the wish as words you walk with; change any word that
 *            isn't yours (Sísí can help phrase it) → "This is mine" → the walk
 *   step     ③ after the walk: one small thing you could do toward it today
 *            (three of Sísí's, or your own; "Not today" is always fine)
 *            ④ then, if you like, keep this moment as a postcard
 *
 * ② (the walk) and ⑤ (kept) happen in the meadow itself, in Sísí's words.
 */

type Mode = "affirm" | "step";

const FALLBACK_STEPS = [
  "Write one line about how it would feel",
  "Look at one picture of it, slowly",
  "Do one small thing the way you would there",
];

export function WalkWithItPaper({
  open,
  mode,
  star,
  onClose,
  onBegin,
  onStep,
  onPostcard,
}: {
  open: boolean;
  mode: Mode;
  star: Star | null;
  onClose: () => void;
  /** ① kept: the words to walk with */
  onBegin: (affirmation: string) => void;
  /** ③ chosen (or null: not today) */
  onStep: (step: string | null) => void;
  /** ④ "Keep a postcard" (false: not now) */
  onPostcard: (keep: boolean) => void;
}) {
  return (
    <FocusPaper
      open={open && !!star}
      onClose={onClose}
      title={mode === "affirm" ? "Walk with it" : "A small step"}
      titleId="wwi-title"
      className="wwi-focus"
    >
      {star && (mode === "affirm" ? <Affirm key={`a-${star.id}`} star={star} onBegin={onBegin} /> : <Step key={`s-${star.id}`} star={star} onStep={onStep} onPostcard={onPostcard} />)}
      <style jsx global>{`
        .wwi-body { padding-bottom: 4px; }
        /* Sísí speaks: her lines, left-aligned like the title above them */
        .wwi-lead, .wwi-q, .wwi-sub {
          text-align: left; font-family: var(--font-editorial); font-weight: 400;
          font-size: clamp(18px, 4.9vw, 20px); line-height: 1.35; text-wrap: pretty;
        }
        .wwi-lead { margin: 0 0 16px; color: var(--sisi-ink); }
        .wwi-q { margin: 0; color: var(--sisi-ink); }
        .wwi-sub { margin: 2px 0 18px; color: var(--ink-60, rgba(0, 0, 0, 0.55)); }
        .wwi-words {
          width: 100%;
          min-height: 92px;
          resize: none;
          font-family: var(--font-editorial);
          font-style: italic;
          font-size: clamp(19px, 5.2vw, 21px);
          line-height: 1.35;
          text-align: center;
          padding: 16px 14px;
        }
        .wwi-from { margin: 8px 2px 0; font-size: 13px; color: var(--ink-60, rgba(0, 0, 0, 0.55)); text-align: left; }
        .wwi-from em { font-style: italic; }
        .wwi-help { display: block; margin: 10px auto 0; }
        /* hand-drawn boxes, like every other choice, button and field in Sísí */
        .wwi-suggest {
          display: block; width: 100%; margin: 10px 0 0; padding: 10px 14px; border-radius: 14px; cursor: pointer; background: none;
          border: 1px solid transparent; border-image: url("/assets/ui/sketch-box-thin-soft.svg") 24 / 24px / 0 stretch;
          font-family: var(--font-editorial); font-size: var(--text-body); color: var(--sisi-ink); text-align: center;
        }
        .wwi-suggest small { display: block; font-size: var(--text-meta); color: var(--ink-60); margin-bottom: 2px; }
        .wwi-actions { margin-top: 18px; display: grid; gap: 6px; justify-items: center; }
        .wwi-actions .ds-btn { width: 100%; }
        .wwi-choices { display: flex; flex-direction: column; gap: 10px; }
        .wwi-choice {
          display: flex; align-items: center; width: 100%; min-height: 56px; padding: 12px 16px; text-align: left;
          border-radius: 14px; cursor: pointer; background: none; color: var(--sisi-ink);
          border: 1px solid transparent; border-image: url("/assets/ui/sketch-box-thin-ink.svg") 24 / 24px / 0 stretch;
          font-family: var(--font-editorial); font-size: var(--text-body); line-height: 1.3;
          transition: background-color var(--motion-instant) ease, opacity var(--motion-instant) ease;
        }
        .wwi-choice:hover { background: var(--ink-08); }
        .wwi-choice[aria-pressed="true"] { border-image-source: url("/assets/ui/sketch-box-bold-ink.svg"); background: var(--ink-08); }
        .wwi-choices.has-pick .wwi-choice[aria-pressed="false"] { opacity: 0.55; }
        .wwi-choice--own { border-image-source: url("/assets/ui/sketch-box-thin-soft.svg"); color: var(--ink-60); }
        .wwi-choice--wait { color: transparent; border-image-source: url("/assets/ui/sketch-box-thin-soft.svg"); background: linear-gradient(90deg, rgba(0,0,0,0.03), rgba(0,0,0,0.07), rgba(0,0,0,0.03)); background-size: 200% 100%; animation: wwiWait 1.4s linear infinite; }
        @keyframes wwiWait { to { background-position: -200% 0; } }
        .wwi-own { width: 100%; margin-top: 8px; }
      `}</style>
    </FocusPaper>
  );
}

function Pane({ children, k }: { children: React.ReactNode; k: string }) {
  return (
    <motion.div key={k} className="wwi-body" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.3 } }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
      {children}
    </motion.div>
  );
}

/* ① the words to walk with */
function Affirm({ star, onBegin }: { star: Star; onBegin: (a: string) => void }) {
  const [text, setText] = useState(() => affirmationFor(star));
  const [asking, setAsking] = useState(false);
  const [offer, setOffer] = useState<string | null>(null);
  const changed = text.trim() !== star.wish.trim();

  const help = async () => {
    if (asking || !text.trim()) return;
    setAsking(true);
    try {
      const r = await fetch("/api/present-tense", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ wish: text.trim() }) });
      const { line } = (await r.json()) as { line: string | null };
      setOffer(line ?? "");
    } catch {
      setOffer("");
    }
    setAsking(false);
  };

  return (
    <Pane k="affirm">
      <p className="wwi-lead">
        Read it slowly.
        <br />
        Change any word that doesn’t feel like yours.
      </p>
      <textarea className="ds-field wwi-words" rows={3} maxLength={160} value={text} onChange={(e) => setText(e.target.value)} aria-label="The words you walk with" />
      {changed && (
        <p className="wwi-from">
          from your wish · <em>“{star.wish.trim()}”</em>
        </p>
      )}
      {offer === null ? (
        <button type="button" className="ds-text-action wwi-help" onClick={help} disabled={asking}>
          {asking ? "Sísí is thinking…" : "Help me say it"}
        </button>
      ) : offer ? (
        <button
          type="button"
          className="wwi-suggest"
          onClick={() => {
            setText(offer);
            setOffer(null);
          }}
        >
          <small>Sísí would say</small>“{offer}”
        </button>
      ) : (
        <p className="wwi-from">It already sounds like you.</p>
      )}
      <div className="wwi-actions">
        <button type="button" className="ds-btn ds-btn--primary" disabled={!text.trim()} onClick={() => onBegin(text.trim())}>
          This is mine
        </button>
      </div>
    </Pane>
  );
}

/* ③ one small step, then ④ a postcard if you like */
function Step({ star, onStep, onPostcard }: { star: Star; onStep: (s: string | null) => void; onPostcard: (keep: boolean) => void }) {
  const [stage, setStage] = useState<"choose" | "postcard">("choose");
  const [steps, setSteps] = useState<string[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [own, setOwn] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/small-steps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wish: star.wish, affirmation: affirmationFor(star) }),
    })
      .then((r) => r.json())
      .then(({ steps }: { steps: string[] }) => alive && setSteps(steps?.length ? steps : FALLBACK_STEPS))
      .catch(() => alive && setSteps(FALLBACK_STEPS));
    return () => {
      alive = false;
    };
  }, [star]);

  const chosen = own !== null ? own.trim() : picked;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {stage === "choose" ? (
        <Pane k="choose">
          <p className="wwi-q">What is one small thing you could do toward it today?</p>
          <p className="wwi-sub">It can be very small.</p>
          <div className={`wwi-choices${own === null && picked ? " has-pick" : ""}`} role="group" aria-label="Small steps">
            {(steps ?? ["", "", ""]).map((s, i) =>
              steps ? (
                <button
                  key={s}
                  type="button"
                  className="wwi-choice"
                  aria-pressed={own === null && picked === s}
                  onClick={() => {
                    setOwn(null);
                    setPicked(s);
                  }}
                >
                  {s}
                </button>
              ) : (
                <span key={i} className="wwi-choice wwi-choice--wait" aria-hidden>
                  ·
                </span>
              ),
            )}
            {own === null ? (
              <button type="button" className="wwi-choice wwi-choice--own" onClick={() => setOwn("")}>
                + Write my own
              </button>
            ) : (
              <input
                className="ds-field wwi-own"
                autoFocus
                maxLength={90}
                placeholder="Something small, for today"
                value={own}
                onChange={(e) => setOwn(e.target.value)}
              />
            )}
          </div>
          <div className="wwi-actions">
            <button
              type="button"
              className="ds-btn ds-btn--primary"
              disabled={!chosen}
              onClick={() => {
                onStep(chosen!);
                setStage("postcard");
              }}
            >
              I will try this
            </button>
            <button type="button" className="ds-text-action" onClick={() => onStep(null)}>
              Not today
            </button>
          </div>
        </Pane>
      ) : (
        <Pane k="postcard">
          <p className="wwi-q">Keep this moment?</p>
          <p className="wwi-sub">
            A photo or a few words, if you like.
            <br />
            How is it connected to your wish?
          </p>
          <div className="wwi-actions">
            <button type="button" className="ds-btn ds-btn--primary" onClick={() => onPostcard(true)}>
              Keep a postcard
            </button>
            <button type="button" className="ds-text-action" onClick={() => onPostcard(false)}>
              Not now
            </button>
          </div>
        </Pane>
      )}
    </AnimatePresence>
  );
}
