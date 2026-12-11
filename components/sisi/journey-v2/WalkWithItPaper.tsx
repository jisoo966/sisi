"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { SisiChatCharacter } from "@/components/sisi/journey-v2/SisiChatCharacter";
import { FocusPaper, IconCheck, StarGlyph } from "@/components/ds";
import type { Star } from "@/lib/myStars";
import { affirmationFor } from "@/lib/today";
import { HoldToReceive } from "@/components/sisi/journey-v2/HoldToReceive";

/**
 * WalkWithItPaper — the two papers of "Walk with it" (the home's one action).
 *
 *   affirm   ① read the wish as words you walk with; change any word that
 *            isn't yours (Sísí can help phrase it) → hold the paw on the
 *            words' paper (Sísí peeks over it) → a stamp stays → the walk
 *   step     ③ after the ritual: one small step you'd like to take for this wish
 *            (your own words; "Help me find a step" offers three). It is
 *            kept for the wish (lib/smallStep) — nothing to report today.
 *   tried    ④ "I tried it": kept on the wish, and, if you like, one line on
 *            how it felt (never needed for the step to count)
 *
 * ② (the walk) and Sísí's asks happen in the meadow itself, in her words.
 */

type Mode = "affirm" | "step" | "tried";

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
  onReceived,
  onSeeCalendar,
  onStep,
  onFeel,
  stepText,
}: {
  open: boolean;
  mode: Mode;
  star: Star | null;
  onClose: () => void;
  /** ① stamped: the words are kept, today counts as walked */
  onReceived: (affirmation: string) => void;
  /** ① after the stamp: "Let’s walk" */
  onBegin: (affirmation: string) => void;
  /** ① after the stamp: see today's paw on the wish's calendar */
  onSeeCalendar: () => void;
  /** ③ chosen (or null: not today) */
  onStep: (step: string | null) => void;
  /** ④ how it felt (null: skipped), and whether to do it again tomorrow */
  onFeel: (line: string | null, again: boolean) => void;
  /** ④ the step that was tried */
  stepText?: string | null;
}) {
  // Sísí on the sheet's top edge: listening; eyes closed while you hold the paw
  const [held, setHeld] = useState(false);
  return (
    <FocusPaper
      open={open && !!star}
      onClose={onClose}
      title={mode === "affirm" ? "Walk with it" : mode === "tried" ? "Your little step" : "A small step"}
      titleId="wwi-title"
      className="wwi-focus"
      decoration={mode === "affirm" ? <SisiChatCharacter expression={held ? "comfort" : "listening"} /> : undefined}
    >
      {star &&
        (mode === "affirm" ? (
          <Affirm key={`a-${star.id}`} star={star} onBegin={onBegin} onReceived={onReceived} onSeeCalendar={onSeeCalendar} onHeldChange={setHeld} />
        ) : mode === "tried" ? (
          <Tried key={`t-${star.id}`} star={star} step={stepText ?? ""} onFeel={onFeel} />
        ) : (
          <Step key={`s-${star.id}`} star={star} onStep={onStep} />
        ))}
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
        /* Walk with it: the day, the words, a stamp */
        .wwi-focus .scc-stage { left: 74%; width: clamp(120px, 34vw, 150px); }
        .wwi-date { margin: 2px 0 0; text-align: center; font-family: var(--font-ui); font-size: 14px; color: var(--sisi-ink); }
        .wwi-quote {
          margin: 14px 0 0; text-align: center; font-family: var(--font-editorial); font-style: italic;
          font-size: calc(var(--text-wish) * 1.12); line-height: 1.28; color: var(--sisi-ink); text-wrap: balance;
        }
        .wwi-edit {
          display: block; margin: 12px 4px 0 auto; padding: 6px 0; background: none; border: 0; cursor: pointer;
          font-family: var(--font-ui); font-size: 14px; color: var(--sisi-ink);
          text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px;
        }
        .wwi-edit:disabled { opacity: 0.4; }
        .wwi-editing { margin-top: 14px; }
        .wwi-stamp-row { margin: 26px 0 6px; }
        .wwi-after { display: grid; gap: 6px; justify-items: center; margin-top: 22px; }
        .wwi-after .ds-btn { width: 100%; }
        .wwi-calendar {
          padding: 8px 4px; background: none; border: 0; cursor: pointer;
          font-family: var(--font-ui); font-size: 14px; color: var(--ink-60);
          text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px;
        }
        /* the words: the one big thing on the paper */
        .wwi-words {
          display: block; width: 100%; min-height: 0; resize: none; margin: 0; field-sizing: content;
          padding: 14px 14px; border: 1px solid transparent; border-radius: 14px; background: rgba(255, 252, 244, 0.55);
          border-image: url("/assets/ui/sketch-box-thin-ink.svg") 24 / 24px / 0 stretch;
          font-family: var(--font-editorial); font-style: italic; font-size: var(--text-wish); line-height: 1.3;
          color: var(--sisi-ink); text-align: center; outline: none;
        }

        .wwi-from { margin: 12px 2px 0; font-size: var(--text-meta); color: var(--ink-60, rgba(0, 0, 0, 0.55)); text-align: left; }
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
        /* the wish this step is for, always on top */
        .wwi-wish {
          margin: 0 0 8px; font-family: var(--font-ui); font-size: 13px; line-height: 1.35; color: var(--ink-60);
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .wwi-field {
          display: block; width: 100%; min-height: 0; resize: none; margin: 0; field-sizing: content; box-sizing: border-box;
          padding: 13px 14px; border: 1px solid transparent; border-radius: 14px; background: rgba(255, 252, 244, 0.55);
          border-image: url("/assets/ui/sketch-box-thin-ink.svg") 24 / 24px / 0 stretch;
          font-family: var(--font-editorial); font-size: var(--text-dialogue); line-height: 1.35; color: var(--sisi-ink); outline: none;
        }
        .wwi-field::placeholder { color: var(--ink-40, rgba(0, 0, 0, 0.35)); }
        .wwi-find {
          display: inline-flex; align-items: center; gap: 6px; margin: 12px 0 0 2px; padding: 6px 0; background: none; border: 0; cursor: pointer;
          font-family: var(--font-editorial); font-size: var(--text-body); color: var(--sisi-ink);
          text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px;
        }
        .wwi-find svg { color: var(--sisi-gold, #d4a82a); }
        .wwi-mine {
          display: block; margin: 6px 0 0 2px; padding: 8px 0; background: none; border: 0; cursor: pointer;
          font-family: var(--font-ui); font-size: 14px; color: var(--ink-60);
          text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px;
        }
        /* the step: upright and the largest thing (not another affirmation) */
        .wwi-step { margin: 0; font-family: var(--font-editorial); font-weight: 400; font-size: calc(var(--text-dialogue) * 1.2); line-height: 1.3; color: var(--sisi-ink); text-wrap: pretty; }
        .wwi-again { display: inline-flex; align-items: center; gap: 9px; margin: 10px 0 0; padding: 6px 0; cursor: pointer; font-family: var(--font-ui); font-size: 14px; color: var(--sisi-ink); }
        .wwi-again input { position: absolute; opacity: 0; width: 1px; height: 1px; }
        .wwi-box { display: grid; place-items: center; width: 18px; height: 18px; border-radius: 5px; border: 1.5px solid var(--ink-40, rgba(0,0,0,.35)); color: var(--sisi-paper, #fff); }
        .wwi-again input:checked + .wwi-box { background: var(--sisi-ink); border-color: var(--sisi-ink); }
        .wwi-again input:focus-visible + .wwi-box { outline: 2px solid var(--sisi-ink); outline-offset: 2px; }
        .wwi-tried { display: flex; align-items: center; gap: 8px; margin: 14px 0 0; font-family: var(--font-ui); font-size: 14px; color: var(--sisi-ink); }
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
function Affirm({
  star,
  onBegin,
  onReceived,
  onSeeCalendar,
  onHeldChange,
}: {
  star: Star;
  onBegin: (a: string) => void;
  onReceived: (a: string) => void;
  onSeeCalendar: () => void;
  onHeldChange: (held: boolean) => void;
}) {
  const [text, setText] = useState(() => affirmationFor(star));
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [offer, setOffer] = useState<string | null>(null);
  const [stamped, setStamped] = useState(false);
  const [day] = useState(() => new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }));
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
      <p className="wwi-date">{day}</p>
      {editing ? (
        <div className="wwi-editing">
          <textarea
            className="wwi-words"
            rows={1}
            maxLength={160}
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="The words you walk with"
          />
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
          ) : null}
          <button type="button" className="wwi-edit" disabled={!text.trim()} onClick={() => setEditing(false)}>
            Done
          </button>
        </div>
      ) : (
        <>
          <p className="wwi-quote">‘{text.trim()}’</p>
          {/* once stamped the words are kept: the link steps back, its space stays */}
          <button type="button" className="wwi-edit" style={stamped ? { visibility: "hidden" } : undefined} onClick={() => setEditing(true)}>
            Edit words
          </button>
        </>
      )}
      {!editing && (
        <div className="wwi-stamp-row">
          <HoldToReceive
            disabled={!text.trim()}
            onHeldChange={onHeldChange}
            onReceived={() => {
              setStamped(true);
              onReceived(text.trim());
            }}
          />
          {/* no hurry: the print stays; walk on when you're ready */}
          {stamped && (
            <motion.div className="wwi-after" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.7, duration: 0.4 } }}>
              <button type="button" className="ds-btn ds-btn--primary" onClick={() => onBegin(text.trim())}>
                Let’s walk
              </button>
              <button type="button" className="wwi-calendar" onClick={onSeeCalendar}>
                See today on its calendar
              </button>
            </motion.div>
          )}
        </div>
      )}
    </Pane>
  );
}

/* the wish a step is for: information, quietly on top */
function WishTag({ star }: { star: Star }) {
  return <p className="wwi-wish">{star.wish}</p>;
}

/* ③ one small step you'd like to take (your words, or one of three) */
function Step({ star, onStep }: { star: Star; onStep: (s: string | null) => void }) {
  const [text, setText] = useState("");
  const [steps, setSteps] = useState<string[] | null>(null);
  const [finding, setFinding] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const showing = finding || steps !== null; // the three, in place of the field

  const find = () => {
    setFinding(true);
    setPicked(null);
    fetch("/api/small-steps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wish: star.wish, affirmation: affirmationFor(star) }),
    })
      .then((r) => r.json())
      .then(({ steps }: { steps: string[] }) => setSteps(steps?.length ? steps : FALLBACK_STEPS))
      .catch(() => setSteps(FALLBACK_STEPS))
      .finally(() => setFinding(false));
  };
  const chosen = (showing ? picked : text.trim()) || null;

  return (
    <Pane k="choose">
      <WishTag star={star} />
      <p className="wwi-q">What’s one small step you’d like to take?</p>
      <p className="wwi-sub">Starting small is more than enough.</p>
      <div className="wwi-gap" />
      {!showing ? (
        <>
          <textarea
            className="wwi-field"
            rows={1}
            maxLength={90}
            placeholder="In your own words"
            aria-label="Your small step"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="button" className="wwi-find" onClick={find}>
            <StarGlyph size={14} /> Help me find a step
          </button>
        </>
      ) : (
        <>
          <div className="wwi-choices" role="group" aria-label="Small steps">
            {(steps ?? ["", "", ""]).map((s, i) =>
              steps && !finding ? (
                <button key={s} type="button" className="wwi-choice" aria-pressed={picked === s} onClick={() => setPicked(s)}>
                  <span className="wwi-dot" aria-hidden />
                  <span>{s}</span>
                </button>
              ) : (
                <span key={i} className="wwi-choice wwi-choice--wait" aria-hidden>
                  ·
                </span>
              ),
            )}
          </div>
          <button
            type="button"
            className="wwi-mine"
            onClick={() => {
              if (picked) setText(picked); // what you picked, to change in your own words
              setSteps(null);
              setPicked(null);
            }}
          >
            {picked ? "Change the words" : "Write my own"}
          </button>
        </>
      )}
      <div className="wwi-actions">
        <button type="button" className="ds-btn ds-btn--primary" disabled={!chosen} onClick={() => chosen && onStep(chosen)}>
          I’ll try this
        </button>
        <button type="button" className="ds-text-action" onClick={() => onStep(null)}>
          Not today
        </button>
      </div>
    </Pane>
  );
}

/* ④ tried: kept on the wish; one line on how it felt, only if you like */
function Tried({ star, step, onFeel }: { star: Star; step: string; onFeel: (line: string | null, again: boolean) => void }) {
  const [line, setLine] = useState("");
  const [again, setAgain] = useState(false); // by default it's done, kept as tried
  return (
    <Pane k="tried">
      <WishTag star={star} />
      <p className="wwi-step">{step}</p>
      <p className="wwi-tried">
        <IconCheck size={15} /> You tried it. It’s kept with your wish.
      </p>
      <label className="wwi-again">
        <input type="checkbox" checked={again} onChange={(e) => setAgain(e.target.checked)} />
        <span className="wwi-box" aria-hidden>{again && <IconCheck size={13} />}</span>
        Do this again tomorrow
      </label>
      <div className="wwi-gap" />
      <p className="wwi-q">How did it feel?</p>
      <div className="wwi-gap" style={{ height: 10 }} />
      <textarea
        className="wwi-field"
        rows={1}
        maxLength={200}
        placeholder="One line, if you like"
        aria-label="How did it feel?"
        value={line}
        onChange={(e) => setLine(e.target.value)}
      />
      <div className="wwi-actions">
        <button type="button" className="ds-btn ds-btn--primary" disabled={!line.trim()} onClick={() => onFeel(line.trim(), again)}>
          Keep it
        </button>
        <button type="button" className="ds-text-action" onClick={() => onFeel(null, again)}>
          Skip
        </button>
      </div>
    </Pane>
  );
}
