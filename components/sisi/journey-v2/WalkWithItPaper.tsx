"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { FocusPaper } from "@/components/ds";
import type { Star } from "@/lib/myStars";
import { affirmationFor } from "@/lib/today";
import { HoldToReceive, PawShape } from "@/components/sisi/journey-v2/HoldToReceive";

/**
 * WalkWithItPaper — the two papers of "Walk with it" (the home's one action).
 *
 *   affirm   ① read the wish as words you walk with; change any word that
 *            isn't yours (Sísí can help phrase it) → hold the paw to receive
 *            them (a paw stamp stays on the paper) → the walk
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
  const [stage, setStage] = useState<"choose" | "postcard">("choose");
  useEffect(() => {
    if (open) setStage("choose");
  }, [open, mode]);
  return (
    <FocusPaper
      open={open && !!star}
      onClose={onClose}
      title={mode === "affirm" ? "Walk with it" : stage === "postcard" ? "A postcard" : "A small step"}
      titleId="wwi-title"
      className="wwi-focus"
    >
      {star && (mode === "affirm" ? <Affirm key={`a-${star.id}`} star={star} onBegin={onBegin} /> : <Step key={`s-${star.id}`} star={star} stage={stage} setStage={setStage} onStep={onStep} onPostcard={onPostcard} />)}
      <style jsx global>{`
        .wwi-body { padding-bottom: 4px; }
        /* one order on every paper: the title above (FocusPaper) → Sísí's ask
           (dialogue) → a quiet hint → the thing itself → one way on */
        .wwi-lead, .wwi-q {
          margin: 0; text-align: left; font-family: var(--font-editorial); font-weight: 400;
          font-size: var(--text-dialogue); line-height: 1.4; color: var(--sisi-ink); text-wrap: pretty;
        }
        .wwi-sub {
          margin: 2px 0 0; text-align: left; font-family: var(--font-editorial);
          font-size: var(--text-body); line-height: 1.4; color: var(--ink-60, rgba(0, 0, 0, 0.55));
        }
        .wwi-gap { height: 16px; }
        /* the words: the one big thing on the paper */
        .wwi-words {
          display: block; width: 100%; min-height: 0; resize: none; margin: 0; field-sizing: content;
          padding: 18px 16px; border: 1px solid transparent; border-radius: 16px; background: rgba(255, 252, 244, 0.55);
          border-image: url("/assets/ui/sketch-box-thin-soft.svg") 24 / 24px / 0 stretch;
          font-family: var(--font-editorial); font-style: italic; font-size: var(--text-wish); line-height: 1.3;
          color: var(--sisi-ink); text-align: center; outline: none;
        }
        .wwi-words:focus { border-image-source: url("/assets/ui/sketch-box-thin-ink.svg"); }
        .wwi-from { margin: 8px 2px 0; font-size: var(--text-meta); color: var(--ink-60, rgba(0, 0, 0, 0.55)); text-align: left; }
        .wwi-from em { font-style: italic; }
        .wwi-help {
          display: inline-flex; align-items: center; gap: 5px; margin: 10px 0 0 2px; padding: 6px 0;
          background: none; border: 0; cursor: pointer; font-family: var(--font-editorial);
          font-size: var(--text-body); color: var(--ink-60, rgba(0, 0, 0, 0.55));
        }
        .wwi-help:disabled { opacity: 0.6; }
        .wwi-help svg { color: var(--sisi-gold, #d4a82a); }
        .wwi-suggest {
          display: block; width: 100%; margin: 10px 0 0; padding: 12px 16px; border-radius: 14px; cursor: pointer; background: none;
          border: 1px solid transparent; border-image: url("/assets/ui/sketch-box-thin-soft.svg") 24 / 24px / 0 stretch;
          font-family: var(--font-editorial); font-style: italic; font-size: var(--text-dialogue); color: var(--sisi-ink); text-align: left;
        }
        .wwi-suggest small { display: block; font-style: normal; font-size: var(--text-meta); color: var(--ink-60); margin-bottom: 2px; }
        .wwi-actions { margin-top: 22px; display: grid; gap: 4px; justify-items: center; }
        .wwi-actions--hold { margin-top: 18px; }
        .wwi-words-wrap { position: relative; }
        /* the stamp: pressed into the paper's corner, a crayon paw in ink */
        .wwi-stamp {
          position: absolute; right: 10px; bottom: -12px; fill: var(--sisi-ink); opacity: 0.82;
          transform: rotate(-14deg); animation: wwi-stamp 420ms cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
        }
        @keyframes wwi-stamp {
          0% { opacity: 0; transform: rotate(-14deg) scale(1.5); }
          60% { opacity: 0.9; transform: rotate(-14deg) scale(0.94); }
          100% { opacity: 0.82; transform: rotate(-14deg) scale(1); }
        }
        @media (prefers-reduced-motion: reduce) { .wwi-stamp { animation: none; } }
        .wwi-actions .ds-btn { width: 100%; }
        /* small steps: a quiet list, one picked */
        .wwi-choices { display: flex; flex-direction: column; gap: 8px; }
        .wwi-choice {
          display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; padding: 11px 14px; text-align: left;
          border-radius: 14px; cursor: pointer; background: none; color: var(--sisi-ink);
          border: 1px solid transparent; border-image: url("/assets/ui/sketch-box-thin-soft.svg") 24 / 24px / 0 stretch;
          font-family: var(--font-editorial); font-size: var(--text-body); line-height: 1.35;
          transition: background-color var(--motion-instant) ease;
        }
        .wwi-dot {
          flex: none; width: 16px; height: 16px; border-radius: 50%; box-sizing: border-box;
          border: 1.5px solid var(--ink-40, rgba(0, 0, 0, 0.3)); display: grid; place-items: center;
        }
        .wwi-choice[aria-pressed="true"] { border-image-source: url("/assets/ui/sketch-box-thin-ink.svg"); background: rgba(255, 252, 244, 0.6); }
        .wwi-choice[aria-pressed="true"] .wwi-dot { border-color: var(--sisi-ink); }
        .wwi-choice[aria-pressed="true"] .wwi-dot::after { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--sisi-ink); }
        .wwi-choice--own {
          min-height: 44px; border-image: none; border: 0; padding: 6px 2px; color: var(--ink-60);
        }
        .wwi-choice--own .wwi-dot { border-style: dashed; }
        .wwi-choice--wait { color: transparent; background: linear-gradient(90deg, rgba(0,0,0,0.03), rgba(0,0,0,0.07), rgba(0,0,0,0.03)); background-size: 200% 100%; animation: wwiWait 1.4s linear infinite; }
        @keyframes wwiWait { to { background-position: -200% 0; } }
        .wwi-own { width: 100%; margin-top: 2px; }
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
  const [stamped, setStamped] = useState(false);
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
      <p className="wwi-lead">Read it slowly.</p>
      <p className="wwi-sub">Change any word that doesn’t feel like yours.</p>
      <div className="wwi-gap" />
      <div className="wwi-words-wrap">
        <textarea className="wwi-words" rows={1} maxLength={160} value={text} readOnly={stamped} onChange={(e) => setText(e.target.value)} aria-label="The words you walk with" />
        {/* received: a small paw stamp stays on the paper */}
        {stamped && (
          <svg className="wwi-stamp" viewBox="0 0 24 24" width="34" height="34" aria-hidden>
            <PawShape />
          </svg>
        )}
      </div>
      {changed && (
        <p className="wwi-from">
          from your wish · <em>“{star.wish.trim()}”</em>
        </p>
      )}
      {offer === null ? (
        <button type="button" className="wwi-help" onClick={help} disabled={asking}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" />
          </svg>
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
      ) : null /* the words are already right: Sísí says nothing, the way on is below */}
      <div className="wwi-actions wwi-actions--hold">
        <HoldToReceive
          disabled={!text.trim()}
          onReceived={() => {
            setStamped(true);
            // the stamp settles on the paper, then the walk
            setTimeout(() => onBegin(text.trim()), 1100);
          }}
        />
      </div>
    </Pane>
  );
}

/* ③ one small step, then ④ a postcard if you like */
function Step({
  star,
  stage,
  setStage,
  onStep,
  onPostcard,
}: {
  star: Star;
  stage: "choose" | "postcard";
  setStage: (s: "choose" | "postcard") => void;
  onStep: (s: string | null) => void;
  onPostcard: (keep: boolean) => void;
}) {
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
          <div className="wwi-gap" />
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
                  <span className="wwi-dot" aria-hidden />
                  <span>{s}</span>
                </button>
              ) : (
                <span key={i} className="wwi-choice wwi-choice--wait" aria-hidden>
                  ·
                </span>
              ),
            )}
            {own === null ? (
              <button type="button" className="wwi-choice wwi-choice--own" onClick={() => setOwn("")}>
                <span className="wwi-dot" aria-hidden />
                <span>Write my own</span>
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
          <p className="wwi-q">Would you like to keep this moment?</p>
          <p className="wwi-sub">A photo or a few words, if you like.</p>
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
