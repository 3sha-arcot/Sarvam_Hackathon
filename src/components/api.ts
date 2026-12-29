import type { AppState } from "@/contracts/types";

class RouteError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

/** Calls one of our routes. If it fails, the error is a sentence a person can read. */
export async function api<T = AppState>(path: string, body?: unknown, method = "POST", signal?: AbortSignal): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch(path, body === undefined ? { signal, cache: "no-store", method: method === "DELETE" ? method : "GET" } : {
    signal, method, body: form ? body : JSON.stringify(body), headers: form ? {} : { "content-type": "application/json" },
  }).catch(() => { throw new RouteError(0, "We can’t reach Kal Pakka. Check your internet and try again."); });
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) throw new RouteError(res.ok ? 0 : res.status, data?.error ?? "Something went wrong. Please try again.");
  return data as T;
}

export const transientFailure = (err: unknown) =>
  err instanceof RouteError && (err.status === 0 || err.status >= 500);

export const problemIn = (err: unknown) =>
  (err instanceof Error && err.message) || "Something went wrong. Please try again.";

let opening: Promise<AppState> | null = null;

/** Your board. A new visitor gets their own copy of the sample story. */
export function openBoard(): Promise<AppState> {
  // One at a time, or two requests from a new visitor would start two stories and show the wrong one.
  opening ??= api("/api/state")
    .catch((err) => {
      if (err instanceof RouteError && err.status === 401) return api("/api/session", { kind: "story" });
      throw err;
    })
    .finally(() => { opening = null; });
  return opening;
}
