import "server-only";
import type { Reply } from "@/contracts/types";
import { db } from "@/db/client";

export interface SavedBahana {
  words: string;
  label: Reply | null;
  consent: true;
}

const memoryBahana: SavedBahana[] = [];

function hasSupabase(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Saves an opted-in excuse as plain text only. */
export async function saveBahana(row: SavedBahana): Promise<void> {
  if (hasSupabase()) {
    const { error } = await db().from("bahana").insert(row);
    if (error) throw new Error(error.message);
    return;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Supabase settings are missing. See .env.example.");
  }
  memoryBahana.push(row);
}

/** Exposed for route tests running without Supabase. */
export function getMemoryBahana(): readonly SavedBahana[] {
  return memoryBahana;
}

/** Exposed for route tests running without Supabase. */
export function clearMemoryBahana(): void {
  memoryBahana.length = 0;
}
