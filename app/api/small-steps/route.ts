import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { withinLimit } from "@/lib/server/aiLimit";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

/**
 * /api/small-steps — "What is one small thing you could do toward it today?"
 *   POST { wish, affirmation? } → { steps: string[] }  (0–3)
 *
 * Three small, doable actions for today, in the person's language. Never a
 * promise about the outcome; nothing that costs much, takes long or needs
 * anyone else's yes. An empty list when nothing could be made (the paper
 * then offers its own gentle choices).
 */

const SYSTEM = `You suggest small actions for a gentle manifestation app. Someone is walking with a wish today. Offer THREE small things they could do toward it today.

What matters most: on first reading, the person should feel "yes, that's for this wish" — the link to the wish is plain, not clever. Think like a warm, wise friend who knows what this wish is really about (the feeling under it), and suggest what that friend would say.

- each one doable today, in under 20 minutes, without money beyond a little, and without needing anyone else to agree
- human and felt: about the people, the body, the heart and the everyday life the wish is about
- one may be a small way to live as if it is already here (in the shape of this wish, not a generic lifestyle habit)
- plain, everyday words; a verb first; specific (who, what, where) but never pushy
- avoid: lifestyle or aesthetic tips (tidying a surface, an outfit, a candle, a playlist) unless the wish is about them; vague, abstract or figurative phrasing ("land" in any form, "let it land", "move through", "hold space", "invite", "notice energy"); "visualize", "believe", "affirm" — each line should be something you could picture someone actually doing
- the same language as the wish; sentence case; at most 9 words each; no numbering, no quotes, no dashes, no emoji, no exclamation marks
- no symbolic gestures (opening a door or window to "let things in", clearing space to "make room", leaving a chair empty): every step must make sense taken literally, with no symbolism to explain
- never assume who is in their life (a partner, family, people they live with)
- never promise or imply the result

When the wish is a feeling or a belief rather than a thing, suggest ordinary moments where they could feel it. For example, for "Good things come to me easily": Say yes the next time someone offers to help / Write down one good thing that came easily this week / Take the easy way for one task today. (An example of the kind, never to copy.)

Return exactly three lines, one action per line, nothing else.`;

export async function POST(req: Request) {
  try {
    const { wish, affirmation } = (await req.json()) as { wish?: string; affirmation?: string };
    const w = (wish ?? "").trim().slice(0, 200);
    if (!w || !process.env.ANTHROPIC_API_KEY) return NextResponse.json({ steps: [] });
    if (!(await withinLimit(req, "small-steps", 30))) return NextResponse.json({ steps: [] });
    const a = (affirmation ?? "").trim().slice(0, 200);

    const res = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 200,
      system: SYSTEM,
      messages: [{ role: "user", content: a && a !== w ? `Wish: ${w}\nIn their words: ${a}` : `Wish: ${w}` }],
    });
    const steps = res.content
      .map((c) => (c.type === "text" ? c.text : ""))
      .join("")
      .split("\n")
      .map((l) => l.replace(/^[\s\-•*\d.)]+/, "").replace(/^["“]|["”]$/g, "").trim())
      .filter((l) => l.length > 2 && l.length <= 80)
      .slice(0, 3);
    return NextResponse.json({ steps });
  } catch (err) {
    console.error("small-steps:", err);
    return NextResponse.json({ steps: [] });
  }
}
