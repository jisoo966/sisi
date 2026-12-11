import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { withinLimit } from "@/lib/server/aiLimit";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

/**
 * /api/small-steps — "What is one small thing you could do toward it today?"
 *   POST { wish, affirmation? } → { steps: string[] }  (0–3)
 *
 * Three aligned actions for today: small choices that fit the wish (a goal:
 * steps toward it; an affirmation: everyday moments of living it). Each is
 * written with a reason it connects (the model's own check, never shown).
 * Never a promise about the outcome. An empty list when nothing could be
 * made (the paper then offers its own gentle choices).
 */

const SYSTEM = `You suggest small steps for a gentle manifestation app. Someone is walking with a wish today. A small step is an aligned action: a small choice, today, that fits the life or the way of being they are wishing for. Its purpose is that they feel "there is something I can do for this wish today."

1. First decide what kind of wish it is.
- A specific goal (a job, a home, a person, a skill, an amount): suggest small actions that lead directly toward it. For example, "Find work I love": look up one company you are curious about; send one question about the work to someone who does it.
- A broad affirmation (a feeling, a belief, a way of being): suggest small everyday choices in which they get to live that sentence. For example, "Good things come to me easily": noticing good things, accepting help or kindness, setting down a little of doing everything alone.

2. Every suggestion must:
- have a link to the wish that is understood at once, with nothing to explain
- be something they can choose and do themselves; most should not need anyone else to act first
- be small enough to try today without strain
- be different from the other two (three different kinds of choice, not one idea three ways)
- not fall back on generic wellbeing (drink water, go for a walk, journal) unless the wish is about exactly that
- not repeat what the app already offers: no reflecting, no writing down good things, signs or gratitude lists

3. Avoid:
- symbolic gestures that take the wish's words literally: no opening a window or a door so good things "come in", no clearing space to "make room"
- reading "accepting" or "receiving" as saying yes to anything: no "say yes to an invitation or offer you would usually decline", no buying or ordering something for yourself
- saying or implying that an action will bring the result, or that an uncomfortable feeling must go before the wish can come true
- assuming who is in their life (a partner, family, people they live with)

For example, for "Good things come to me easily":
Let a compliment land. Just say "thank you."
Ask for help with one small thing today.
Thank someone for a little kindness you received.
Use at most one of these as written; the rest must be your own. Take the way they connect (receiving something good, allowing help, acknowledging what has already been given) and find fresh, concrete moments of it.

4. Check each one before you give it. Ask yourself: why does this connect to the wish? Would they know at once what to do? If the link needs a strained metaphor to explain, replace it with another.

Write the steps in warm, plain, concise English (or the wish's own language): one action per sentence, at most 12 words, sentence case, no numbering, no emoji, no exclamation marks.

Output exactly three lines, nothing else. Each line: the step, then " || ", then one short reason it connects to the wish (the reason is for checking and is never shown).`;

export async function POST(req: Request) {
  try {
    const { wish, affirmation } = (await req.json()) as { wish?: string; affirmation?: string };
    const w = (wish ?? "").trim().slice(0, 200);
    if (!w || !process.env.ANTHROPIC_API_KEY) return NextResponse.json({ steps: [] });
    if (!(await withinLimit(req, "small-steps", 30))) return NextResponse.json({ steps: [] });
    const a = (affirmation ?? "").trim().slice(0, 200);

    const res = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 400,
      system: SYSTEM,
      messages: [{ role: "user", content: a && a !== w ? `Wish: ${w}\nIn their words: ${a}` : `Wish: ${w}` }],
    });
    const steps = res.content
      .map((c) => (c.type === "text" ? c.text : ""))
      .join("")
      .split("\n")
      .map((l) => l.split("||")[0]) // the reason after "||" is the model's check, not for the screen
      .map((l) => l.replace(/^[\s\-•*\d.)]+/, "").replace(/^["“](?=[^"”]*$)|(?<=^[^"“]*)["”]$/g, "").trim())
      .filter((l) => l.length > 2 && l.length <= 90)
      .slice(0, 3);
    return NextResponse.json({ steps });
  } catch (err) {
    console.error("small-steps:", err);
    return NextResponse.json({ steps: [] });
  }
}
