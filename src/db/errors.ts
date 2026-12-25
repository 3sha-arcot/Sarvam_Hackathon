import { unstable_rethrow } from "next/navigation";
import { z } from "zod";

/** An error whose message is written for the person using the app. */
export class UserError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

/** Runs a route and turns every failure into `{ error: "a sentence a person can read" }`. */
export async function answer(work: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await work(), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    unstable_rethrow(err); // Next.js uses errors of its own to mark a route as dynamic
    if (err instanceof UserError) return Response.json({ error: err.message }, { status: err.status });
    if (err instanceof z.ZodError || err instanceof SyntaxError) {
      return Response.json({ error: "Something in that request was missing or wrong." }, { status: 400 });
    }
    console.error("A route failed:", err instanceof Error ? err.message : "unknown error");
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
