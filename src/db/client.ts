import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Gives up if no reply starts in time. Without this, one stuck connection leaves a visitor looking at grey buttons. */
async function within(ms: number, input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const late = new AbortController();
  const timer = setTimeout(() => late.abort(new Error("The database didn't reply in time.")), ms);
  try {
    return await fetch(input, { ...init, signal: init.signal ? AbortSignal.any([init.signal, late.signal]) : late.signal });
  } finally { clearTimeout(timer); } // a big file can take longer to arrive, once it has started
}

/** Reading is tried again on a new connection. A change isn't, because the first try may have worked. */
export async function patient(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const method = init.method ?? (input instanceof Request ? input.method : "GET");
  if (method !== "GET" && method !== "HEAD") return within(15_000, input, init);
  return within(4_000, input, init).catch((err) => {
    if (init.signal?.aborted) throw err;
    return within(10_000, input, init);
  });
}

/** Server only. The service key skips row level security, so never send it to the browser. */
export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase settings are missing. See .env.example.");
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: patient },
  });
  return client;
}
