import "server-only";
import { z } from "zod";

export type ProviderCode =
  | "off" | "bad_request" | "denied" | "no_credits" | "not_found" | "conflict" | "busy" | "timeout" | "down" | "malformed";

/** Something went wrong at Sarvam. It never holds what was sent or what came back. */
export class ProviderError extends Error {
  readonly code: ProviderCode; // written out, because Node runs our scripts without compiling them
  readonly product: string;
  readonly status: number;
  constructor(code: ProviderCode, product: string, status = 0) {
    super(`Sarvam ${product} ${status ? `returned ${status}` : code}`);
    this.code = code;
    this.product = product;
    this.status = status;
  }
}

function codeFor(status: number): ProviderCode {
  if (status === 401 || status === 403) return "denied";
  if (status === 402) return "no_credits";
  if (status === 404 || status === 410) return "not_found";
  if (status === 409) return "conflict";
  if (status === 429) return "busy";
  return status >= 500 ? "down" : "bad_request";
}

const MAX_WAIT_MS = 8000;
/** How long Sarvam asked us to wait, or a second or two with some luck in it, so retries don't arrive together. */
function pauseFor(res: Response, attempt: number): number {
  const asked = Number(res.headers.get("retry-after"));
  return Number.isFinite(asked) && asked > 0 ? asked * 1000 : 1000 * 2 ** attempt * (0.75 + Math.random() / 2);
}

export interface CallOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  headers?: Record<string, string>;
  body?: object | FormData | Blob;
  timeoutMs?: number;
  /** Tries after the first. Only for "busy" answers, where Sarvam did no work, so nothing is paid for twice. */
  retries?: number;
  /** Safe to send twice, such as a status check. Also retried when Sarvam is down or slow. */
  repeatable?: boolean;
}

/** Every request to Sarvam goes through here: one timeout, one way to retry, one kind of error. */
export async function send(product: string, url: string, options: CallOptions = {}): Promise<Response> {
  const { method = "POST", headers = {}, body, timeoutMs = 20_000, retries = 1, repeatable = method === "GET" } = options;
  const raw = body instanceof FormData || body instanceof Blob;
  // fetch would send our key along to wherever a redirect points, so requests with a key never follow one.
  const keyed = "api-subscription-key" in headers || "Authorization" in headers;
  const started = Date.now();
  for (let attempt = 0; ; attempt++) {
    const last = attempt >= retries;
    let res: Response;
    try {
      res = await fetch(url, {
        method, cache: "no-store", redirect: keyed ? "manual" : "follow",
        headers: { ...headers, ...(body && !raw && { "content-type": "application/json" }) },
        ...(body && { body: raw ? body : JSON.stringify(body) }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      if (repeatable && !last) continue;
      throw new ProviderError(err instanceof Error && err.name === "TimeoutError" ? "timeout" : "down", product);
    }
    if (res.ok) return res;
    const retry = res.status === 429 || res.status === 503 || (repeatable && res.status >= 500);
    const wait = pauseFor(res, attempt);
    if (retry && !last && wait <= MAX_WAIT_MS) {
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }
    // Enough to find it in Sarvam's logs, and nothing private.
    console.warn("Sarvam said no:", JSON.stringify({
      product, status: res.status, ms: Date.now() - started, request: res.headers.get("x-request-id"),
    }));
    throw new ProviderError(codeFor(res.status), product, res.status);
  }
}

/** Sends a request and checks the shape of the answer, so nothing unexpected gets any further. */
export async function ask<T>(product: string, url: string, form: z.ZodType<T>, options?: CallOptions): Promise<T> {
  const res = await send(product, url, options);
  const parsed = form.safeParse(await res.json().catch(() => null));
  if (!parsed.success) throw new ProviderError("malformed", product);
  return parsed.data;
}

export const BASE = "https://api.sarvam.ai";

/** The header for Sarvam's own APIs. Never send it to an upload address, which is another company's server. */
export function modelKey(): Record<string, string> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new ProviderError("off", "key");
  return { "api-subscription-key": key };
}

/** For addresses Sarvam gives us. Only https, and never one that points back inside. */
export function safeUrl(address: string, product: string): string {
  const url = URL.canParse(address) ? new URL(address) : null;
  const inside = /^(localhost|.*\.(local|internal)|\d+(\.\d+){3}|\[.*\])$/i;
  if (url?.protocol !== "https:" || inside.test(url.hostname)) throw new ProviderError("malformed", product);
  return url.href;
}
