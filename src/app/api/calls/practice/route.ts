import type { NextRequest } from "next/server";
import { z } from "zod";
import { SAMPLE_CALL } from "@/voice/sample";
import { isLive } from "@/voice/sarvam";
import { fakeReply, nextReply } from "@/voice/text-agent";

const Body = z.object({
  turns: z.array(z.object({
    who: z.enum(["agent", "contact"]),
    text: z.string().trim().min(1).max(500),
  })).min(2).max(30),
}).refine((b) => b.turns.at(-1)?.who === "contact");

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** The next typed line for the practice page, on a developer's computer only. It saves nothing. */
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production") return fail(404, "Not found."); // it costs credits and has no limits
  if (req.headers.get("sec-fetch-site") !== "same-origin") return fail(403, "Not allowed.");
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail(400, "That message couldn't be read.");
  if (!isLive()) return Response.json(fakeReply(body.data.turns));
  try {
    return Response.json(await nextReply(SAMPLE_CALL, body.data.turns));
  } catch (err) {
    console.error("The text agent failed:", err instanceof Error ? err.message : "unknown error");
    return fail(502, "The agent didn't answer. Please try again.");
  }
}
