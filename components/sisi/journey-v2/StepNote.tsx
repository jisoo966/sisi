"use client";

import { useEffect, useState } from "react";
import { KIND_QUESTION, WritingPage, type WritingPhoto } from "@/components/sisi/WritingPage";
import { compress } from "@/components/sisi/journey-v2/MomentCapture";
import { PaperToast } from "@/components/sisi/journey-v2/PaperToast";
import { haptic } from "@/lib/haptics";
import { createMoment } from "@/lib/momentStore";
import type { EntryKind, Star } from "@/lib/myStars";

/**
 * StepNote — after a small step was tried, "Add a note or photo": the same
 * writing page as every note. The wish on top, the step it's about in small
 * letters, then "How did it feel?". A few words, a photo, or both — kept with
 * the wish (the step itself was already kept, with its Starlight).
 */
export function StepNote({ open, star, step, onClose }: { open: boolean; star: Star; step: string; onClose: () => void }) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<WritingPhoto | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  /** it's about the small step (a sign can still be chosen) */
  const [kind, setKind] = useState<EntryKind>("small_step");

  useEffect(() => {
    if (!open) return;
    setSaving(false);
    setError("");
    setKind("small_step");
  }, [open]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const onPhoto = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        setPhoto(await compress(reader.result as string, 1200, 0.85));
        setError("");
      } catch {
        setError("That photo couldn’t be opened. Try another?");
      }
    };
    reader.readAsDataURL(file);
  };

  const canSave = !!photo || !!text.trim();
  const save = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setError("");
    try {
      await createMoment({
        source: "journey_capture",
        type: kind,
        text: text.trim() || null,
        image: photo?.dataURL ?? null,
        imageWidth: photo?.width,
        imageHeight: photo?.height,
        starId: star.id,
      });
      setText("");
      setPhoto(null);
      onClose();
      setToast(`Kept. It’s part of “${star.wish}” now.`);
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
        label="How did it feel?"
        question={kind === "small_step" ? "How did it feel?" : KIND_QUESTION[kind]}
        text={text}
        onText={setText}
        photo={photo}
        onPhoto={onPhoto}
        onRemovePhoto={() => setPhoto(null)}
        wish={star}
        kind={kind}
        onKind={setKind}
        extra={
          // about this step: its words, small, above the question
          kind === "small_step" ? (
            <p className="sn-step">
              {step}
              <style jsx>{`
                .sn-step { margin: 0; font-family: var(--font-ui); font-size: var(--text-meta); line-height: 1.4; color: var(--ink-60); }
              `}</style>
            </p>
          ) : undefined
        }
        saving={saving}
        canSave={canSave}
        onSave={save}
        error={error}
        maxLength={200}
      />
      <PaperToast message={toast} />
    </>
  );
}
