"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconButton, IconCamera, IconChevronDown, IconClose, IconImage, PrimaryButton, StarGlyph, useKeyboardInset } from "@/components/ds";
import { MomentsSharedStyles, Postcard } from "@/components/sisi/moments/shared";
import { takeKeyboard } from "@/lib/keyboard";
import type { EntryKind, Star } from "@/lib/myStars";

/**
 * WritingPage — where a Moment is written: the question is the page.
 *
 *   ┌ sky ────────────────────────────────┐
 *   │ ✦ the wish it belongs to        ✕  │  ← information about this record
 *   │        (postcard photo)             │
 *   │ What did you notice today?          │  ← the question is the placeholder,
 *   │                                     │    the words are the size a Moment
 *   │ [photo] [camera]            [Save]  │  ← is shown in (dialogue)
 *   └ keyboard ───────────────────────────┘    actions ride on the keyboard
 *
 * The Moments paper (memory grain, torn top edge, a soft shadow) over the
 * world. Writing is always "now", so no date is shown. The keyboard opens
 * with the page (the tap that opened it primes it — lib/keyboard).
 */

export type WritingPhoto = { dataURL: string; width: number; height: number };

/** what kind of note it is, and the question each one asks */
export const KIND_LABEL: Record<EntryKind, string> = { something_good: "A sign", small_step: "A small step" };
export const KIND_QUESTION: Record<EntryKind, string> = {
  something_good: "What felt like a sign today?",
  small_step: "What small step did you take?",
};

export function WritingPage({
  open,
  onClose,
  question,
  text,
  onText,
  photo = null,
  onPhoto,
  onRemovePhoto,
  wish = null,
  wishes = [],
  onWish,
  extra,
  saving = false,
  canSave,
  onSave,
  error,
  maxLength = 240,
  label = "Write a moment",
  title = "Reflection",
  hint = "A few words, if you like…",
  kind,
  onKind,
}: {
  open: boolean;
  onClose: () => void;
  question: string;
  text: string;
  onText: (t: string) => void;
  photo?: WritingPhoto | null;
  /** photos are offered only when this is given */
  onPhoto?: (file: File) => void;
  onRemovePhoto?: () => void;
  /** the wish this record belongs to (null: not connected) */
  wish?: Star | null;
  /** the wishes it may be connected to; empty or no onWish: the wish is fixed */
  wishes?: Star[];
  onWish?: (s: Star | null) => void;
  /** e.g. what kind of note it is, under the header */
  extra?: React.ReactNode;
  saving?: boolean;
  canSave: boolean;
  onSave: (e?: React.MouseEvent<HTMLElement>) => void;
  error?: string;
  maxLength?: number;
  label?: string;
  /** the page's name, at the top */
  title?: string;
  /** the field's quiet placeholder (the question is shown above it) */
  hint?: string;
  /** A sign · A small step (shown when onKind is given) */
  kind?: EntryKind | null;
  onKind?: (k: EntryKind) => void;
}) {
  useKeyboardInset(open);
  const [picking, setPicking] = useState(false);
  const libraryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) setPicking(false);
  }, [open]);

  // the field takes the keyboard over once, as the page appears; it grows with the words
  const fit = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };
  const fieldEl = useRef<HTMLTextAreaElement | null>(null);
  const fieldRef = useCallback((el: HTMLTextAreaElement | null) => {
    fieldEl.current = el;
    if (!el) return;
    takeKeyboard(el);
    fit(el);
  }, []);
  // words that arrive already begun (a draft): the field fits them, the caret waits at their end
  useEffect(() => {
    const el = fieldEl.current;
    if (el) fit(el);
  }, [text]);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      const el = fieldEl.current;
      if (el && document.activeElement === el) el.setSelectionRange(el.value.length, el.value.length);
    }, 80);
    return () => clearTimeout(t);
  }, [open]);

  // on a short screen the keyboard leaves little room: the wish and kinds scroll up so the words stay in sight
  const bodyRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);
  const keepInSight = useCallback(() => {
    const body = bodyRef.current, field = fieldEl.current, tools = toolsRef.current;
    if (!body || !field || !tools || document.activeElement !== field) return;
    const over = field.getBoundingClientRect().bottom + 12 - tools.getBoundingClientRect().top;
    if (over <= 0) return;
    // the question goes to the top (not a half-cut pill above it)
    const q = body.querySelector(".wp-q");
    const toQ = q ? q.getBoundingClientRect().top - body.getBoundingClientRect().top - 12 : over;
    body.scrollTop += Math.max(over, toQ);
  }, []);
  useEffect(() => {
    if (!open) return;
    const ts = [250, 600, 1000].map((d) => setTimeout(keepInSight, d));
    const vv = window.visualViewport;
    vv?.addEventListener("resize", keepInSight);
    return () => {
      ts.forEach(clearTimeout);
      vv?.removeEventListener("resize", keepInSight);
    };
  }, [open, keepInSight]);
  useEffect(() => {
    const t = setTimeout(keepInSight, 60);
    return () => clearTimeout(t);
  }, [text, kind, wish, keepInSight]);

  const pickable = !!onWish && wishes.length > 0;
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) onPhoto?.(f);
  };

  if (typeof document === "undefined") return null;
  const root = document.getElementById("sisi-overlay-root") ?? document.body;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="writing"
          className="wp-root"
          role="dialog"
          aria-label={label}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
        >
          {/* tap the world above the paper: put it away (what you wrote waits) */}
          <button type="button" className="wp-away" aria-label="Close" tabIndex={-1} onClick={onClose} />
          <motion.div
            className="wp-lift"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%", transition: { duration: 0.32, ease: [0.55, 0, 0.75, 0.2] } }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={`wp-sheet${picking ? " is-picking" : ""}`}>
              <div className="wp-head">
                <h2 className="wp-title">{title}</h2>
                <IconButton label="Close" onClick={onClose}>
                  <IconClose />
                </IconButton>
              </div>
              <div className="wp-body" ref={bodyRef}>
              {/* the wish it belongs to: a quiet box, a list when it can change */}
              <div className="wp-wishwrap">
                <button
                  type="button"
                  className={`wp-wish${wish ? "" : " is-empty"}${picking ? " is-open" : ""}`}
                  aria-expanded={pickable ? picking : undefined}
                  disabled={!pickable}
                  onMouseDown={(e) => e.preventDefault()} // the keyboard stays while choosing
                  onClick={() => setPicking((p) => !p)}
                >
                  <StarGlyph size={20} />
                  <span className="wp-wish-label">{wish ? wish.wish : "Connect a wish"}</span>
                  {pickable && (
                    <span className="wp-chev" aria-hidden>
                      <IconChevronDown size={22} />
                    </span>
                  )}
                </button>
                {picking && (
                  <div className="wp-wishes" role="listbox" aria-label="Connect to a wish">
                    {wishes.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        role="option"
                        aria-selected={wish?.id === s.id}
                        className="wp-wish-option"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          onWish?.(s);
                          setPicking(false);
                        }}
                      >
                        <StarGlyph size={18} />
                        <span className="wp-wish-text">{s.wish}</span>
                        {wish?.id === s.id && (
                          <svg className="wp-tick" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <path d="M5 12.5l4.5 4.5L19 7.5" />
                          </svg>
                        )}
                      </button>
                    ))}
                    {wish && (
                      <button
                        type="button"
                        className="wp-wish-option is-none"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          onWish?.(null);
                          setPicking(false);
                        }}
                      >
                        Not for a wish
                      </button>
                    )}
                  </div>
                )}
              </div>
              {onKind && (
                <div className="wp-kinds" role="radiogroup" aria-label="What kind of note" onMouseDown={(e) => e.preventDefault()}>
                  {(Object.keys(KIND_LABEL) as EntryKind[]).map((k) => (
                    <button key={k} type="button" role="radio" aria-checked={kind === k} className={`wp-kind${kind === k ? " is-on" : ""}`} onClick={() => onKind(k)}>
                      {KIND_LABEL[k]}
                    </button>
                  ))}
                </div>
              )}
              {extra && <div className="wp-extra">{extra}</div>}

                {photo && (
                  <div className="wp-photo">
                    <Postcard image={photo.dataURL} className="wp-postcard" />
                    {onRemovePhoto && (
                      <button type="button" className="wp-photo-x" aria-label="Remove the photo" onClick={onRemovePhoto}>
                        <IconClose size={16} />
                      </button>
                    )}
                  </div>
                )}
                <p className="wp-q">{question}</p>
                <textarea
                  ref={fieldRef}
                  className="wp-field"
                  rows={1}
                  maxLength={maxLength}
                  value={text}
                  placeholder={hint}
                  aria-label={question}
                  onFocus={() => setTimeout(keepInSight, 350)}
                  onChange={(e) => {
                    onText(e.target.value);
                    fit(e.target);
                  }}
                />
                {error && (
                  <p className="ds-error" role="alert">
                    {error}
                  </p>
                )}
              </div>

              {/* the actions ride on the keyboard */}
              <div className="wp-tools" ref={toolsRef}>
                {onPhoto && (
                  <>
                    <IconButton label="Add a photo" onMouseDown={(e) => e.preventDefault()} onClick={() => libraryRef.current?.click()}>
                      <IconImage />
                    </IconButton>
                    <IconButton label="Take a photo" onMouseDown={(e) => e.preventDefault()} onClick={() => cameraRef.current?.click()}>
                      <IconCamera />
                    </IconButton>
                  </>
                )}
                <span className="wp-tools-gap" />
                <PrimaryButton className="wp-save" loading={saving} disabled={!canSave || saving} onMouseDown={(e) => e.preventDefault()} onClick={onSave}>
                  Save
                </PrimaryButton>
              </div>
            </div>
          </motion.div>
          <input ref={libraryRef} type="file" accept="image/*" hidden onChange={onFile} />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
          <MomentsSharedStyles />
          <style jsx global>{`
            .wp-root { position: fixed; inset: 0; z-index: var(--z-modal); pointer-events: none; }
            .wp-root > * { pointer-events: auto; }
            .wp-away { position: absolute; inset: 0; border: 0; padding: 0; background: none; cursor: default; -webkit-tap-highlight-color: transparent; }
            /* the sheet rests on the world: a soft shadow along its torn top edge */
            .wp-lift {
              position: absolute; left: 0; right: 0; bottom: 0; top: calc(var(--safe-top) + 64px);
              filter: drop-shadow(0 -3px 6px rgba(16, 45, 50, 0.32)) drop-shadow(0 -10px 24px rgba(16, 45, 50, 0.26));
            }
            /* the Moments paper: memory grain, a torn top edge, rounded top corners */
            .wp-sheet {
              position: absolute; inset: 0; display: flex; flex-direction: column; color: var(--sisi-ink);
              background: var(--sisi-paper) var(--grain-memory) 0 0 / var(--grain-size); background-blend-mode: multiply;
              -webkit-mask: var(--deckle-mask-sheet); mask: var(--deckle-mask-sheet);
              border-radius: 18px 18px 0 0;
              --wp-bottom: max(var(--ds-kb, 0px), var(--safe-bottom));
            }
            .wp-head {
              flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
              /* paper edge · 16 · the row; sides on the screen gutter (as Moments) */
              --wp-gutter: var(--stage-padding, clamp(16px, 5vw, 24px)); /* the overlay sits outside the stage */
              padding: var(--space-4) calc(var(--wp-gutter) - 10px) 0 var(--wp-gutter);
            }
            .wp-title { margin: 0; font-family: var(--font-editorial); font-weight: 400; font-size: var(--text-screen-title); color: var(--sisi-ink); }
            .wp-wishwrap { position: relative; z-index: 5; }
            .wp-wish {
              display: flex; align-items: center; gap: 12px; width: 100%; min-height: 54px; padding: 9px 14px 9px 16px; cursor: pointer;
              background: rgba(255, 252, 244, 0.5); color: var(--sisi-ink); text-align: left;
              border: 1px solid transparent; border-radius: 14px; border-image: url("/assets/ui/sketch-box-thin-ink.svg") 24 / 24px / 0 stretch;
              font-family: var(--font-ui); font-size: 16px; line-height: 1.3; -webkit-tap-highlight-color: transparent;
            }
            .wp-wish > svg, .wp-wish-option > svg:first-child { flex: none; color: var(--sisi-gold, #d4a82a); }
            .wp-wish:disabled { cursor: default; }
            .wp-wish.is-empty { color: var(--ink-60); }
            .wp-wish-label { flex: 1; min-width: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
            .wp-chev { flex: none; display: inline-flex; transition: transform 200ms var(--ease-sisi); }
            .wp-wish.is-open .wp-chev { transform: rotate(180deg); }
            .wp-wishes {
              position: absolute; left: 0; right: 0; top: calc(100% + 4px);
              display: flex; flex-direction: column; padding: 4px 0; overflow: hidden;
              background: var(--sisi-paper) var(--grain-memory) 0 0 / var(--grain-size); background-blend-mode: multiply;
              border: 1px solid transparent; border-radius: 14px; border-image: url("/assets/ui/sketch-box-thin-ink.svg") 24 / 24px / 0 stretch;
              box-shadow: 0 10px 24px rgba(16, 45, 50, 0.16);
            }
            .wp-wish-option {
              display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 10px 16px; border: 0; background: none; cursor: pointer;
              text-align: left; color: var(--sisi-ink); font-family: var(--font-ui); font-size: 16px; line-height: 1.3;
            }
            .wp-wish-option + .wp-wish-option { box-shadow: inset 0 1px 0 var(--ink-08); }
            .wp-wish-option[aria-selected="true"] { background: rgba(246, 220, 140, 0.28); }
            .wp-wish-text { flex: 1; min-width: 0; }
            .wp-tick { flex: none; }
            .wp-wish-option.is-none { color: var(--ink-60); font-size: 14px; min-height: 44px; }
            /* A sign · A small step: one pill, one side filled */
            .wp-kinds {
              display: inline-flex; gap: 2px; margin: var(--space-3) 0 0; padding: 3px;
              border: 1px solid transparent; border-image: url("/assets/ui/sketch-pill-thin-ink.svg") 24 / 20px / 0 stretch;
            }
            .wp-kind {
              min-height: 38px; padding: 0 16px; border: 0; border-radius: 999px; background: none; cursor: pointer;
              font-family: var(--font-ui); font-size: 15px; color: var(--sisi-ink); -webkit-tap-highlight-color: transparent;
              transition: background-color var(--motion-instant) ease, color var(--motion-instant) ease;
            }
            .wp-kind.is-on { background: var(--sisi-ink); color: var(--sisi-paper); }
            .wp-q {
              margin: var(--space-5) 0 var(--space-3); font-family: var(--font-editorial); font-weight: 400; font-size: calc(var(--text-dialogue) * 1.25);
              line-height: 1.3; color: var(--sisi-ink); text-wrap: pretty;
            }
            .wp-extra { padding: var(--space-4) 0 0; }
            .wp-body {
              flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
              /* room below, so the question can always scroll up to the top while the keyboard is up */
              padding: var(--space-3) var(--stage-padding, clamp(16px, 5vw, 24px)) calc(var(--wp-bottom) + 80px + 25vh);
              scrollbar-width: none;
              /* what scrolls under the title softens away */
              -webkit-mask: linear-gradient(transparent, #000 14px); mask: linear-gradient(transparent, #000 14px);
            }
            .wp-body::-webkit-scrollbar { display: none; }
            /* the postcard: lifted off the page a little; 24px above the words */
            .wp-photo { position: relative; width: 140px; margin: var(--space-5) auto 0; transform: rotate(-2.5deg); }
            .wp-postcard { width: 100%; filter: drop-shadow(0 1px 2px rgba(16, 45, 50, 0.14)) drop-shadow(0 8px 16px rgba(16, 45, 50, 0.16)); }
            .wp-postcard > .mm-art:first-child { filter: none; }
            .wp-photo-x {
              position: absolute; top: 4px; right: -6px; width: 28px; height: 28px; border-radius: 50%; border: 0;
              display: inline-flex; align-items: center; justify-content: center; background: var(--sisi-paper); color: var(--sisi-ink);
              box-shadow: 0 1px 4px rgba(16, 45, 50, 0.25); cursor: pointer;
            }
            /* the words are the size a Moment is shown in */
            .wp-field {
              display: block; width: 100%; min-height: 48px; resize: none; overflow: hidden; border: 0; outline: none; padding: 0; margin: 0;
              background: none; color: var(--sisi-ink);
              font-family: var(--font-editorial); font-weight: 300; font-size: var(--text-dialogue); line-height: var(--leading-dialogue);
              letter-spacing: var(--tracking-editorial);
            }
            .wp-field::placeholder { color: var(--ink-35); }
            .wp-field { font-size: var(--text-body); font-weight: 400; }
            .wp-tools {
              position: absolute; left: 0; right: 0; bottom: var(--wp-bottom); z-index: 3;
              display: flex; align-items: center; gap: 2px; padding: 6px var(--space-4) 8px calc(var(--space-4) - 10px);
              transition: bottom 220ms var(--ease-sisi), opacity 160ms ease;
            }
            /* choosing a wish: the list has the page */
            .wp-sheet.is-picking .wp-tools { opacity: 0; pointer-events: none; }
            /* a short screen with the keyboard up: everything a little closer, so the words stay in sight */
            @media (max-height: 700px) {
              .wp-head { padding-top: 0; }
              .wp-body { padding-top: 2px; }
              .wp-field { min-height: 24px !important; }
              .wp-wish { min-height: 44px; padding-top: 6px; padding-bottom: 6px; font-size: 15px; }
              .wp-wish-label { -webkit-line-clamp: 1; }
              .wp-kinds { margin-top: var(--space-2); }
              .wp-extra { padding-top: var(--space-2); }
              .wp-kind { min-height: 32px; font-size: 14px; }
              .wp-q { margin: var(--space-2) 0 6px; font-size: var(--text-dialogue); }
            }
            .wp-tools-gap { flex: 1; }
            .wp-save { min-height: 40px !important; height: 40px; padding: 0 20px !important; }
            /* nothing to save yet: an outline, not a grey block */
            .wp-save:disabled { background: none !important; color: var(--ink-40, rgba(0, 0, 0, 0.4)) !important; box-shadow: inset 0 0 0 1px var(--ink-20, rgba(0, 0, 0, 0.18)) !important; opacity: 1 !important; }
          `}</style>
        </motion.div>
      )}
    </AnimatePresence>,
    root,
  );
}
