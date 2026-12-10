import { createClient } from "@/lib/supabase/server";

/**
 * lib/server/aiLimit — a gentle ceiling on the routes that ask Claude.
 *
 * Each person (their account — guests have an anonymous one — or, without
 * one, their network address) may ask a route a number of times an hour.
 * Far more than anyone walking with Sísí would, far less than a script.
 *
 * Counted per running server (Fluid Compute keeps them warm), so it is a
 * ceiling against scripts, not exact accounting; the spend limit on the
 * Anthropic account is the last word.
 */

const HOUR = 60 * 60 * 1000;
const seen = new Map<string, number[]>();

export async function withinLimit(req: Request, route: string, perHour: number): Promise<boolean> {
  let who: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    who = data.user?.id ?? null;
  } catch {
    who = null;
  }
  // without an account: by address, and half as many
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const key = `${route}:${who ?? `ip:${ip}`}`;
  const limit = who ? perHour : Math.max(1, Math.floor(perHour / 2));

  const now = Date.now();
  const recent = (seen.get(key) ?? []).filter((t) => now - t < HOUR);
  if (recent.length >= limit) {
    seen.set(key, recent);
    return false;
  }
  recent.push(now);
  seen.set(key, recent);

  // keep the map small
  if (seen.size > 5000) {
    for (const [k, v] of Array.from(seen)) if (!v.some((t) => now - t < HOUR)) seen.delete(k);
  }
  return true;
}
