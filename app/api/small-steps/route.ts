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

- each one doable today, in under 20 minutes, without money beyond a little, and without needing anyone else to agree
- concrete and specific to this wish (not "visualize" or "believe"), but never pushy
- one may be a way to live a little as if it is already here (a slow morning the way they would there, wearing what they would wear)
- the same language as the wish; sentence case; at most 9 words each; no numbering, no quotes, no emoji, no exclamation marks
- never promise or imply the result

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
