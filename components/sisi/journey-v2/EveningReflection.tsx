"use client";

import { useEffect, useState } from "react";
import { WritingPage } from "@/components/sisi/WritingPage";
import { PaperToast } from "@/components/sisi/journey-v2/PaperToast";
import { haptic } from "@/lib/haptics";
import { addSign, type Star } from "@/lib/myStars";
import { createMoment } from "@/lib/momentStore";
import { awardStarlight } from "@/lib/starlight";

/**
 * EveningReflection — at night Sísí asks one short thing: "What felt good
 * today?" — on the same writing page as every other note (WritingPage).
 *
 * Offered at most once per evening (after 7pm), only when nothing else is
 * open, and never required: closing it is "not tonight" until tomorrow.
 * The sentence is kept with the Current Star (a sign) and Starlight.
 */

const KEY = "sisi:evening-offered";

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

/** Should the evening reflection be offered right now? */
export function eveningDue(): boolean {
  if (typeof window === "undefined") return false;
  const h = new Date().getHours();
  if (h < 19 && h >= 4) return false;
  try {
    return localStorage.getItem(KEY) !== todayKey();
  } catch {
    return false;
  }
}
function markOffered() {
  try {
    localStorage.setItem(KEY, todayKey());
  } catch {
    // ignore
  }
}

export function EveningReflection({
  open,
  star,
  onClose,
}: {
  open: boolean;
  star: Star | null;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    markOffered();
    setError("");
    setSaving(false);
  }, [open]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const save = async () => {
    const note = text.trim();
    if (!note || saving) return;
    setSaving(true);
    setError("");
    try {
      if (star) {
        const sign = await addSign(star.id, note, "manual", "something_good");
        awardStarlight({ source: "something_good_saved", sourceId: sign.id, starId: star.id });
      } else {
        await createMoment({ source: "journey_capture", type: "something_good", text: note, image: null, starId: null });
      }
      setText("");
      onClose();
      setToast(star ? `Kept. It’s part of “${star.wish}” now.` : "Kept. It’s in your Moments.");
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
        label="Evening reflection"
        title="Evening reflection"
        question="What felt good today?"
        text={text}
        onText={setText}
        wish={star}
        saving={saving}
        canSave={!!text.trim()}
        onSave={save}
        error={error}
        maxLength={200}
      />
      <PaperToast message={toast} />
    </>
  );
}
