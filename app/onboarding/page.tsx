"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { IconMoon, IconPath, IconPencil, IconSend, PrimaryButton, StatusChip, TextAction, useKeyboardInset } from "@/components/ds";
import { LOCAL_ONLY } from "@/lib/dataMode";
import { createClient } from "@/lib/supabase/client";
import { createStar, saveStar } from "@/lib/myStars";
import { SisiChatCharacter } from "@/components/sisi/journey-v2/SisiChatCharacter";
import { coverWithClouds } from "@/lib/cloudVeil";
import { usePageBg } from "@/lib/usePageBg";

export const dynamic = "force-dynamic";

/**
 * /onboarding — the beginning, under one night sky.
 *
 *   gather  stars and dust gather into Sísí (plays on its own; a tap skips)
 *   name    "Hello, I'm Sísí. What should I call you?"
 *   wish    the first wish, in the person's own words (a chip starts a sentence)
 *   send    Sísí holds the Star; "Send it up" lets it fly
 *   sky     the camera rises with it: "Your Star is in the sky"
 *   ways    how we'll spend time with it (three lines) → "Begin my journey"
 *
 * One sky image throughout: its lower, bluer part first; the camera rises
 * with the Star to its darkest top. "Begin my journey" descends through the
 * clouds to the Journey (lib/cloudVeil.ts), where the Map is shown once
 * (MapWelcome, flagged by sisi:map-welcome).
 */

type Step = "gather" | "name" | "wish" | "send" | "sky" | "ways";

const ART = "/V2/onboarding/";

/** how far up the sky the camera is (background-position y) */
const SKY_Y: Record<Step, string> = {
  gather: "100%",
  name: "100%",
  wish: "100%",
  send: "100%",
  sky: "45%",
  ways: "0%",
};

/** a chip starts the sentence; the words stay theirs to change */
const STARTERS: { label: string; wish: string }[] = [
  { label: "Calm days", wish: "My days feel calm and light." },
  { label: "Love & connection", wish: "I am loved, and I love freely." },
  { label: "Abundance", wish: "Good things come to me easily." },
  { label: "Meaningful work", wish: "I do work I love, and it loves me back." },
];

/** stardust: where each mote starts (px from the gathering point) and its delay (s) */
const DUST: [number, number, number][] = [
  [-150, -260, 0], [120, -300, 0.08], [-60, -340, 0.16], [170, -180, 0.05], [-180, -120, 0.12],
  [60, -220, 0.22], [-110, -200, 0.28], [140, -90, 0.18], [-30, -280, 0.34], [90, -340, 0.3],
  [-160, -30, 0.24], [190, -260, 0.38], [20, -160, 0.42], [-90, -90, 0.36],
];

const fade = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.5 } },
  exit: { opacity: 0, transition: { duration: 0.3 } },
};

export default function OnboardingPage() {
  usePageBg("#06101f");
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<Step>("gather");
  const [name, setName] = useState("");
  const [wish, setWish] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  /** the wish field is shown (a starter was picked, or "Write my own") */
  const [writing, setWriting] = useState(false);
  /** "Send it up" pressed: the Star is flying, the ground falls away */
  const [flying, setFlying] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const member = useRef<{ id: string; email?: string } | null>(null);

  useKeyboardInset(step === "name" || step === "wish");

  // already begun → the Journey
  useEffect(() => {
    (async () => {
      let user: { id: string; email?: string; is_anonymous?: boolean } | null = null;
      try {
        user = (await createClient().auth.getUser()).data.user;
      } catch {
        // offline: begin as a guest
      }
      if (user && !user.is_anonymous && !LOCAL_ONLY) {
        const { data: profile } = await createClient()
          .from("profiles")
          .select("onboarded, display_name")
          .eq("id", user.id)
          .maybeSingle();
        if (profile?.onboarded) {
          // remembered on this device too, so the Journey never sends them back here
          localStorage.setItem("sisi:guest-onboarded", "true");
          if (profile.display_name) localStorage.setItem("sisi:guest-name", profile.display_name);
          return router.replace("/journey");
        }
        if (profile?.display_name) setName(profile.display_name);
        member.current = { id: user.id, email: user.email };
      } else {
        if (localStorage.getItem("sisi:guest-onboarded") === "true") return router.replace("/journey");
        const n = localStorage.getItem("sisi:guest-name");
        if (n) setName(n);
      }
      // development only: /onboarding?at=send opens one screen directly
      const at = process.env.NODE_ENV !== "production" ? new URLSearchParams(location.search).get("at") : null;
      if (at && at in SKY_Y) {
        setName((v) => v || "Jisoo");
        setWish("My days feel calm and light.");
        setStep(at as Step);
      }
      setReady(true);
    })();
  }, [router]);

  // the gathering plays on its own
  useEffect(() => {
    if (!ready || step !== "gather") return;
    const t = setTimeout(() => setStep("name"), 750);
    return () => clearTimeout(t);
  }, [ready, step]);

  // the Star rests in the sky a moment, then Sísí says how the days go
  useEffect(() => {
    if (step !== "sky") return;
    const t = setTimeout(() => setStep("ways"), 4200);
    return () => clearTimeout(t);
  }, [step]);

  const keepName = () => {
    if (!name.trim()) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    setStep("wish");
  };

  const pick = (s: (typeof STARTERS)[number]) => {
    setPicked(s.label);
    setWish(s.wish);
    setWriting(true);
  };

  const makeStar = () => {
    if (!wish.trim()) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    setStep("send");
  };

  const sendUp = () => {
    if (flying) return;
    setFlying(true);
    setTimeout(() => {
      setStep("sky");
      setFlying(false);
    }, 1350);
  };

  const begin = async () => {
    if (leaving) return;
    setLeaving(true);
    const n = name.trim();
    const star = createStar(wish, "someday", []);
    try {
      localStorage.setItem("sisi:guest-name", n);
      localStorage.setItem("sisi:guest-onboarded", "true");
      if (member.current) {
        await createClient().from("profiles").upsert({
          id: member.current.id,
          email: member.current.email,
          display_name: n,
          onboarded: true,
        });
      } else {
        localStorage.setItem("sisi:guest", "true");
        localStorage.setItem("sisi:guest-name", n);
        localStorage.setItem("sisi:guest-onboarded", "true");
        document.cookie = `sisi_guest=1; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
      }
      await saveStar(star);
    } catch (err) {
      console.error("onboarding save failed:", err);
    }
    // the Journey shows the Map once, after the landing
    localStorage.setItem("sisi:map-welcome", "pending");
    localStorage.removeItem("sisi:tour");
    await coverWithClouds();
    router.replace(`/journey?walk=${star.id}`);
  };

  // the sky is there at once, even while we check who you are
  if (!ready)
    return (
      <main style={{ position: "relative", height: "100dvh", overflow: "hidden", background: "#06101f" }}>
        <div
          aria-hidden
          style={{ position: "absolute", inset: 0, background: `#06101f url(${ART}sky.webp) no-repeat`, backgroundSize: "max(164%, 82dvh) auto", backgroundPosition: "50% 100%" }}
        />
      </main>
    );

  return (
    <main className="onb" onClick={step === "gather" ? () => setStep("name") : step === "sky" ? () => setStep("ways") : undefined}>
      <motion.div
        className="onb-sky"
        aria-hidden
        initial={false}
        animate={{ backgroundPositionY: SKY_Y[flying ? "sky" : step] }}
        transition={{ duration: flying ? 1.5 : 1.6, ease: [0.45, 0, 0.25, 1] }}
      />

      <AnimatePresence mode="wait">
        {/* gather → name: one meadow. Sísí appears once and stays; only her words change */}
        {(step === "gather" || step === "name") && (
          <motion.div key="meadow" className="onb-layer" {...fade} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
            {/* stardust drifts in from the sky and gathers at one point */}
            <div className="onb-gather" aria-hidden>
              {DUST.map(([x, y, d], k) => (
                <motion.span
                  key={k}
                  className="onb-dust"
                  initial={{ x, y, opacity: 0, scale: 1 }}
                  animate={{ x: 0, y: 0, opacity: [0, 1, 1, 0], scale: [1, 1, 0.6, 0.3] }}
                  transition={{ duration: 0.6, delay: d * 0.35, ease: [0.5, 0, 0.3, 1], times: [0, 0.2, 0.85, 1] }}
                />
              ))}
              {/* where they meet, a soft light opens… */}
              <motion.span
                className="onb-glow"
                initial={{ opacity: 0, scale: 0.2 }}
                animate={{ opacity: [0, 0.7, 0], scale: [0.3, 1, 1.25] }}
                transition={{ duration: 0.8, delay: 0.4, ease: "easeOut", times: [0, 0.4, 1] }}
              />
            </div>
            {/* while you type, she steps up above the field (a little smaller), never behind it */}
            <div className="onb-stand">
            {/* …the ground under her, then Sísí herself */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.45 }}>
              <Ground />
            </motion.div>
            <motion.img
              // her tail sits to the left: the picture is nudged 12px so her face is centred
              src={`${ART}sisi-sit.webp`}
              alt="Sísí"
              className="onb-art onb-fox"
              style={{ width: 170, left: "calc(50% - 97px)", bottom: 220, transformOrigin: "50% 100%" }}
              initial={{ opacity: 0, scale: 0.97, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
            />
            </div>
            {/* her greeting just above her head (she is the one asking); the name field
                where you write, just above the keyboard */}
            {step === "name" && (
              <>
                <motion.div
                  className="ds-note onb-bubble onb-greet t-dialogue"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
                >
                  Hello, I’m Sísí.
                  <br />
                  What should I call you?
                </motion.div>
                <motion.form
                  className="onb-name"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.35, delay: 0.12, ease: [0.22, 1, 0.36, 1] } }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    keepName();
                  }}
                >
                  <input
                    className="ds-field ds-on-dark"
                    value={name}
                    onChange={(e) => setName(e.target.value.slice(0, 40))}
                    placeholder="Your name"
                    aria-label="Your name"
                    autoComplete="given-name"
                    enterKeyHint="send"
                  />
                  <button type="submit" className="ds-icon-btn onb-send" aria-label="Continue" disabled={!name.trim()}>
                    <IconSend size={20} />
                  </button>
                </motion.form>
              </>
            )}
          </motion.div>
        )}

        {step === "wish" && (
          <motion.div key="wish" className="onb-layer">
            {/* the paper rises from below (solid all the way — never a see-through ghost) */}
            <motion.div
              className="onb-sheet-wrap"
              initial={{ y: "100%" }}
              animate={{ y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } }}
              exit={{ y: "100%", transition: { duration: 0.35, ease: [0.4, 0, 1, 1] } }}
            >
              {/* Sísí rests her paws on the paper's edge, as in a conversation with her */}
              <SisiChatCharacter expression="listening" />
              <div className="ds-paper onb-sheet">
              <p id="wish-q" className="t-card-title onb-left" style={{ marginBottom: 20 }}>
                What would you like
                <br />
                to welcome?
              </p>
              <div className="onb-starters" role="group" aria-labelledby="wish-q">
                {STARTERS.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    className={`ds-reply-chip ${picked === s.label ? "is-picked" : ""}`}
                    aria-pressed={picked === s.label}
                    onClick={() => pick(s)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              {/* first a choice; the words (and the button) once one is picked, or "Write my own" —
                  a fifth choice of the same kind, only quieter, across the whole row */}
              {!writing ? (
                <button
                  type="button"
                  className="ds-reply-chip onb-own"
                  onClick={() => {
                    setWriting(true);
                    setTimeout(() => document.getElementById("wish-words")?.focus(), 50);
                  }}
                >
                  <IconPencil size={16} /> Write my own
                </button>
              ) : (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.3 } }}>
                  <label className="ds-label onb-wish-label" htmlFor="wish-words">
                    Your wish
                  </label>
                  <textarea
                    id="wish-words"
                    className="ds-field t-body onb-wish"
                    value={wish}
                    onChange={(e) => setWish(e.target.value.slice(0, 160))}
                    placeholder="Write what you hope for…"
                    rows={2}
                  />
                  <div style={{ marginTop: 20 }}>
                    <PrimaryButton block disabled={!wish.trim()} onClick={makeStar}>
                      Make it my Star
                    </PrimaryButton>
                  </div>
                </motion.div>
              )}
              </div>
            </motion.div>
          </motion.div>
        )}

        {step === "send" && (
          <motion.div key="send" className="onb-layer" {...fade} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
            <motion.div className="ds-note onb-bubble" animate={{ opacity: flying ? 0 : 1 }}>
              <p className="t-dialogue" style={{ margin: "0 0 8px" }}>
                Let’s send your wish up to the sky.
              </p>
              <p className="t-affirmation" style={{ margin: 0, color: "var(--ink-80)" }}>
                “{wish.trim()}”
              </p>
            </motion.div>
            {/* the ground falls away as the camera rises with the Star */}
            <motion.div
              className="onb-layer"
              animate={{ y: flying ? "75%" : 0, opacity: flying ? 0 : 1 }}
              transition={{ duration: 1.4, ease: [0.45, 0, 0.55, 1] }}
            >
              <Ground width={210} bottom={165} shift={0} />
              <img src={`${ART}sisi-holding.webp`} alt="Sísí holding your Star" className="onb-art onb-fox" style={{ width: 190, left: "calc(50% - 95px)", bottom: 190 }} />
            </motion.div>
            {/* the Star is its own layer: it leaves her paws and flies up */}
            <motion.img
              src={`${ART}sisi-star.webp`}
              alt=""
              className="onb-art onb-star"
              style={{ width: 32, left: "calc(50% - 47px)", bottom: 295 }}
              animate={
                flying
                  ? { y: [0, -40, -420], x: [0, 6, 60], scale: [1, 1.25, 0.7], opacity: [1, 1, 0] }
                  : { y: [0, -4, 0] }
              }
              transition={flying ? { duration: 1.5, times: [0, 0.25, 1], ease: "easeIn" } : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div className="onb-foot" animate={{ opacity: flying ? 0 : 1 }}>
              <PrimaryButton surface="dark" block onClick={sendUp} disabled={flying}>
                Send it up
              </PrimaryButton>
              <TextAction surface="dark" onClick={() => setStep("wish")} disabled={flying}>
                Change my words
              </TextAction>
            </motion.div>
          </motion.div>
        )}

        {step === "sky" && (
          <motion.div key="sky" className="onb-layer" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
            <motion.img
              src={`${ART}star.webp`}
              alt="Your Star"
              className="onb-art"
              style={{ width: 170, left: "calc(50% - 85px)", top: "20%" }}
              initial={{ opacity: 0.9, scale: 0.22, y: 260 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.div
              className="onb-skyline"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.1, duration: 0.6 }}
            >
              <p className="onb-wish-line">{wish.trim()}</p>
              <StatusChip surface="dark" tone="star">
                Your Star is in the sky
              </StatusChip>
            </motion.div>
          </motion.div>
        )}

        {step === "ways" && (
          <motion.div key="ways" className="onb-layer" {...fade}>
            <motion.img
              src={`${ART}star.webp`}
              alt=""
              className="onb-art"
              style={{ width: 58, right: 32, top: "calc(var(--safe-top, 0px) + 40px)" }}
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
            />
            <div className="ds-note onb-bubble t-dialogue" style={{ top: "calc(var(--safe-top, 0px) + 96px)" }}>
              Your Star is up there now.
              <br />
              Here’s how we’ll spend our days.
            </div>
            <div className="onb-ways-wrap">
              {/* Sísí rests her paws on the paper's edge, as in a conversation with her */}
              <div className="onb-ways-perch">
                <SisiChatCharacter expression="listening" />
              </div>
              <motion.div
                className="ds-paper onb-ways"
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1, transition: { duration: 0.5, delay: 0.2 } }}
              >
                <Way icon={<IconPath size={24} />}>Each day, we walk a little with your wish.</Way>
                <Way icon={<IconPencil size={24} />}>Then one small step, and a postcard if you like.</Way>
                <Way icon={<IconMoon size={24} />}>At night, I’ll ask what felt good.</Way>
              </motion.div>
            </div>
            <div className="onb-foot">
              <PrimaryButton surface="dark" block loading={leaving} onClick={begin}>
                Begin my journey
              </PrimaryButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx global>{`
        .onb {
          position: relative;
          height: 100dvh;
          min-height: 100dvh;
          width: 100%;
          overflow: hidden;
          background: #06101f;
          color: var(--sisi-paper);
        }
        .onb-sky {
          position: absolute;
          inset: 0;
          background: #06101f url(${ART}sky.webp) no-repeat;
          /* sized by the large viewport, so the keyboard never shifts the sky */
          background-size: max(164%, 82lvh) auto;
          background-position: 50% 100%;
        }
        .onb-layer {
          position: absolute;
          inset: 0;
        }
        .onb-art {
          position: absolute;
          display: block;
          user-select: none;
          pointer-events: none;
        }
        .onb-screen {
          mix-blend-mode: screen;
        }
        .onb-stand {
          position: absolute;
          inset: 0;
          pointer-events: none;
          /* her paws (223px up) are the point she scales around */
          transform-origin: 50% calc(100% - 223px);
          transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        /* keyboard up: paws just above the name field (field top = keyboard + 60px) */
        html.kb-open .onb-stand {
          transform: translateY(calc(143px - var(--ds-kb, 0px))) scale(0.72);
        }
        /* the gathering point: just above Sísí's head */
        .onb-gather {
          position: absolute;
          left: 50%;
          bottom: 330px;
          width: 0;
          height: 0;
          pointer-events: none;
        }
        .onb-dust {
          position: absolute;
          left: -3px;
          top: -3px;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #fff4d6;
          box-shadow: 0 0 8px 2px rgba(255, 222, 150, 0.75);
        }
        .onb-glow {
          position: absolute;
          left: -120px;
          top: -60px;
          width: 240px;
          height: 240px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(255, 244, 214, 0.75) 0%, rgba(255, 228, 170, 0.25) 35%, rgba(255, 228, 170, 0) 70%);
        }
        .onb-fox {
          filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.25));
        }
        .onb-star {
          filter: drop-shadow(0 0 10px rgba(255, 214, 120, 0.7));
        }
        .onb-ground {
          position: absolute;
          left: 50%;
          max-width: none;
          pointer-events: none;
        }
        .onb-bubble {
          transition: top 260ms cubic-bezier(0.22, 1, 0.36, 1);
          position: absolute;
          left: 44px;
          right: 44px;
          top: calc(var(--safe-top, 0px) + 110px);
          padding: 16px 20px;
          text-align: left;
          color: var(--sisi-ink);
        }
        .onb-left {
          text-align: left;
          margin: 0;
        }
        .onb-name {
          position: absolute;
          left: 20px;
          right: 20px;
          bottom: calc(max(var(--ds-kb, 0px) + 12px, var(--safe-bottom, 0px) + 44px));
          display: flex;
          gap: 8px;
          align-items: center;
          transition: bottom 200ms ease;
        }
        .onb-name .ds-field {
          flex: 1;
          border-radius: 999px;
          padding: 0 20px;
          min-height: 48px;
        }
        .onb-send {
          background: var(--sisi-paper);
          color: var(--sisi-ink);
        }
        .onb-send:disabled {
          opacity: 0.6;
        }
        /* clearer: where to write, and what's next */
        .onb-name .ds-field.ds-on-dark {
          border-image-source: url("/assets/ui/sketch-box-bold-paper.svg");
          background: rgba(245, 239, 221, 0.08);
        }
        .onb-name .ds-field.ds-on-dark::placeholder {
          color: rgba(245, 239, 221, 0.72);
        }
        /* her words sit just above her head (Sísí's top ≈ 441px up); with the keyboard
           up they rise with her (head ≈ keyboard + 235px) */
        .onb-bubble.onb-greet {
          top: auto;
          bottom: 452px;
          transition: bottom 260ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        html.kb-open .onb-bubble.onb-greet {
          bottom: calc(var(--ds-kb, 0px) + 248px);
        }
        .onb {
          --onb-sheet-top: calc(var(--safe-top, 0px) + 262px);
        }
        .onb-sheet-wrap {
          position: absolute;
          left: 0;
          right: 0;
          top: var(--onb-sheet-top);
          bottom: var(--ds-kb, 0px);
        }
        .onb-sheet {
          position: absolute;
          inset: 0;
          overflow-y: auto;
          border-radius: 26px 24px 0 0;
          padding: 30px 24px calc(32px + var(--safe-bottom, 0px));
          color: var(--sisi-ink);
        }
        /* keyboard up: the paper sits on the keyboard and hugs what's on it (Sísí still on
           its edge), so the words you're writing and the button stay in view */
        html.kb-open .onb-sheet-wrap {
          top: auto;
          bottom: 0; /* the paper runs on under the keyboard (no sky at its corners) */
        }
        html.kb-open .onb-sheet {
          position: relative;
          inset: auto;
          max-height: calc(100dvh - var(--safe-top, 0px) - 112px);
          padding-bottom: calc(var(--ds-kb, 0px) + 16px);
        }
        .ds-reply-chip.is-picked {
          background: var(--ink-08);
          border-image-source: url(/assets/ui/sketch-pill-bold-ink.svg);
        }
        .onb-starters {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }
        .onb-starters .ds-reply-chip {
          width: 100%;
          justify-content: center;
        }
        .onb-own {
          display: flex;
          width: 100%;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 10px;
          color: var(--ink-60);
          opacity: 0.85;
        }
        .onb-wish-label {
          display: block;
          margin-top: 24px;
        }
        .onb-wish {
          min-height: 72px;
          resize: none;
        }
        .onb-foot {
          position: absolute;
          left: 24px;
          right: 24px;
          bottom: calc(var(--safe-bottom, 0px) + 40px);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }
        .onb-skyline {
          position: absolute;
          left: 24px;
          right: 24px;
          top: calc(20% + 222px);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
        }
        .onb-wish-line {
          margin: 0;
          text-align: center;
          color: var(--sisi-paper);
          font-family: var(--font-editorial);
          font-style: italic;
          font-size: var(--text-wish, 24px);
          line-height: 1.3;
        }
        .onb-ways-wrap {
          position: absolute;
          left: 24px;
          right: 24px;
          top: calc(var(--safe-top, 0px) + 360px);
        }
        .onb-ways-perch {
          position: relative;
          height: 0;
          z-index: 3;
        }
        .onb-ways {
          position: relative;
          z-index: 1;
          border-radius: 18px 16px 19px 15px;
          padding: 8px 20px;
          color: var(--sisi-ink);
        }
        .onb-way {
          display: flex;
          gap: 14px;
          align-items: center;
          padding: 12px 0;
        }
        .onb-way + .onb-way {
          border-top: 1px solid var(--ink-08);
        }
        .onb-way p {
          margin: 0;
        }
        .onb-way svg {
          flex: none;
        }
        @media (max-height: 700px) {
          /* a short screen with the keyboard up: only what you're writing and the button */
          html.kb-open .onb-sheet #wish-q,
          html.kb-open .onb-sheet .onb-starters {
            display: none;
          }
          html.kb-open .onb-sheet .onb-wish-label {
            margin-top: 0;
          }
          /* a short screen with the keyboard up: her words move to the top, she stands a little smaller */
          html.kb-open .onb-bubble.onb-greet {
            bottom: calc(var(--ds-kb, 0px) + 226px);
          }
          html.kb-open .onb-stand {
            transform: translateY(calc(143px - var(--ds-kb, 0px))) scale(0.6);
          }
          .onb-ways-wrap {
            top: calc(var(--safe-top, 0px) + 300px);
          }
          .onb {
            --onb-sheet-top: calc(var(--safe-top, 0px) + 200px);
          }
        }
      `}</style>
    </main>
  );
}

/** the little patch of grass Sísí stands on — just under her paws, never a full strip */
function Ground({ width = 240, bottom = 191, shift = -12 }: { width?: number; bottom?: number; shift?: number }) {
  return (
    <img
      src={`${ART}grass.webp`}
      alt=""
      className="onb-ground"
      style={{ width, bottom, marginLeft: -width / 2 + shift }}
      draggable={false}
    />
  );
}

function Way({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="onb-way">
      {icon}
      <p className="t-body">{children}</p>
    </div>
  );
}
