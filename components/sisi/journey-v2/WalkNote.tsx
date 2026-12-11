"use client";

import { useEffect, useState } from "react";
import { KIND_QUESTION, WritingPage } from "@/components/sisi/WritingPage";
import { PaperToast } from "@/components/sisi/journey-v2/PaperToast";
import { haptic } from "@/lib/haptics";
import { addSign, type EntryKind, type Sign, type Star } from "@/lib/myStars";
import { awardStarlight } from "@/lib/starlight";

/**
 * WalkNote — "Leave a small note" while walking with a wish: written right
 * here in the Journey (never a trip up to the Stars). The same writing page
 * as everywhere; the wish is the one being carried; a sign or a small step,
 * kept exactly like Reflect on today (its Star's journal + Moments + Starlight).
 */

/** My small step: “Call someone I love.” */
function stepHint(step: string): string {
  const s = step.trim().replace(/[.]$/, "");
  return `My small step: “${s.charAt(0).toUpperCase()}${s.slice(1)}.”`;
}

export function WalkNote({
  open,
  star,
  onClose,
  onSaved,
  question,
  plain = false,
  step = null,
}: {
  open: boolean;
  star: Star;
  onClose: () => void;
  onSaved?: (s: Sign) => void;
  /** her question (else: what happened along the way, or the kind's own) */
  question?: string;
  /** only the words (no kinds, no toast: the caller shows where it went) */
  plain?: boolean;
  /** today's chosen small step: the note starts as that step, already written (yours to change) */
  step?: string | null;
}) {
  // a sign, or a small step
  const [kind, setKind] = useState<EntryKind>("something_good");
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  // put away keeps the words; saving clears them
  useEffect(() => {
    if (!open) return;
    setError("");
    setSaving(false);
    // after the small step: about that step (its words wait, in grey, as the field's hint)
    setKind(step && !plain ? "small_step" : "something_good");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const save = async () => {
    const t = text.trim();
    if (!t || saving) return;
    setSaving(true);
    setError("");
    try {
      const sign = await addSign(star.id, t, "manual", plain ? undefined : kind);
      awardStarlight({ source: kind === "small_step" ? "small_step_saved" : "something_good_saved", sourceId: sign.id, starId: star.id });
      onSaved?.(sign);
      setText("");
      onClose();
      if (!plain) setToast(`Kept. It’s part of “${star.wish}” now.`);
    } catch {
      haptic("error");
      setError("It didn’t save just now. Try once more?");
    }
    setSaving(false);
  };

  return (
    <>
      <WritingPage
        open={open}
        onClose={onClose}
        label="Leave a small note"
        question={question ?? (plain ? "What happened along the way?" : kind === "small_step" && step ? stepHint(step) : KIND_QUESTION[kind])}
        text={text}
        onText={setText}
        wish={star}
        kind={plain ? undefined : kind}
        onKind={plain ? undefined : setKind}
        saving={saving}
        canSave={!!text.trim()}
        onSave={save}
        error={error}
      />
      <PaperToast message={toast} />
    </>
  );
}
