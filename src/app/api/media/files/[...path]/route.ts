import type { NextRequest } from "next/server";
import { z } from "zod";
import { itemId } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { handoverHtml } from "@/db/handover";
import { one, type Of } from "@/db/items";
import { getSession } from "@/db/session";
import { findTask, getSnapshot } from "@/db/state";
import { store } from "@/db/store";
import { explain } from "@/db/usage";
import { ProviderError, safeUrl, send } from "@/understand/provider";
import { exportStatus } from "@/understand/translate-document";
import { dubFiles, toVtt } from "@/voice/dubbing";

const Type = z.enum(["video", "audio", "subtitles", "document"]);
const SAFE = { "cache-control": "private, no-store", "x-content-type-options": "nosniff" };

/** A finished file, passed on from Sarvam. The browser never sees Sarvam's address, which anyone could open. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/media/files/[...path]">) {
  let file: Response | null = null;
  const res = await answer(async () => {
    const { id } = await getSession(req);
    const [job, kind] = (await ctx.params).path;
    const type = Type.parse(kind);
    const found = await one(id, "job", itemId(job));
    const right = type === "document" ? found.data.kind === "translate_document" : found.data.kind === "dub";
    if (!right || !["completed", "partial"].includes(found.state)) throw new UserError(404, "That file isn't ready.");
    file = await (found.data.sample ? sample(id, found, type) : real(found, type, req.headers.get("range")))
      .catch((err) => { throw explain(err, "Please try again."); });
    return null;
  });
  return res.ok && file ? file : res;
}

async function real(job: Of<"job">, type: z.infer<typeof Type>, range: string | null): Promise<Response> {
  const { id, name = "file" } = job.data.remote;
  const to = job.data.language!;
  const address = type === "document" ? (await exportStatus(id, to)).download_url
    : (await dubFiles(id, to)).find((f) => f.type === type && f.state === "ready")?.address;
  if (!address) throw new ProviderError("not_found", "file");
  const asked = range && /^bytes=\d*-\d*$/.test(range) ? { range } : undefined;
  const got = await send("file", safeUrl(address, "file"), { method: "GET", headers: asked, timeoutMs: 60_000 });
  if (type === "subtitles") return new Response(toVtt(await got.text()), { headers: { ...SAFE, "content-type": "text/vtt; charset=utf-8" } });
  const headers = new Headers(SAFE);
  for (const h of ["content-length", "content-range", "accept-ranges"]) if (got.headers.has(h)) headers.set(h, got.headers.get(h)!);
  if (type === "video") headers.set("content-type", "video/mp4");
  else if (type === "audio") headers.set("content-type", "audio/wav");
  else { // always a download, so a document can never run as a page on our site
    const end = /\.(pdf|html)$/.exec(name)?.[1] ?? "bin";
    headers.set("content-type", "application/octet-stream");
    headers.set("content-disposition", `attachment; filename="handover-${to}.${end}"`);
  }
  return new Response(got.body, { status: got.status, headers });
}

/** Sample mode gives back your own clip or page. The screen says that nothing was translated. */
async function sample(sessionId: string, job: Of<"job">, type: z.infer<typeof Type>): Promise<Response> {
  if (type === "subtitles") {
    return new Response("WEBVTT\n\n00:00.000 --> 00:30.000\nSample: this clip was not dubbed\n", { headers: { ...SAFE, "content-type": "text/vtt" } });
  }
  if (type === "document" && job.taskId) {
    const s = await getSnapshot(sessionId);
    const html = handoverHtml(s, findTask(s, job.taskId)).replace("<body>", "<body><p><strong>Sample: this was not translated.</strong></p>");
    return new Response(html, { headers: { ...SAFE, "content-type": "application/octet-stream", "content-disposition": 'attachment; filename="handover-sample.html"' } });
  }
  const file = await store().getFile(sessionId, job.data.sourceId ?? "");
  if (!file) throw new UserError(404, "That file isn't here any more.");
  return new Response(file.bytes, { headers: {
    ...SAFE, "content-type": type !== "document" ? file.mime : "application/octet-stream", ...(type === "document" && { "content-disposition": 'attachment; filename="sample.pdf"' }),
  } });
}
