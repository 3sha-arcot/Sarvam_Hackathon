import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { LANGS, LANGUAGES } from "@/core/languages";
import { prompt } from "@/core/room";
import { answer, UserError } from "@/db/errors";
import { translated } from "@/db/handover";
import { changeRoom, enter } from "@/db/rooms";
import { getSession, ownSite, visitorIp } from "@/db/session";
import { paid, explain } from "@/db/usage";
import { transcribe } from "@/understand/transcribe";
import { recording } from "@/voice/recording";
import { speak } from "@/voice/tts";

type Context = { params: Promise<{ token: string }> };
const access = async (req: NextRequest, ctx: Context) => enter((await ctx.params).token,
  req.cookies.get("kp_seat")?.value, async () => (await getSession(req)).id);

export const GET = (req: NextRequest, ctx: Context) => answer(async () => (await access(req, ctx)).view());

const Action = z.strictObject({
  action: z.enum(["join","say","sample","stop","confirm"]), version: z.int().positive(), cursor: z.int().nonnegative().optional(),
  text: z.string().trim().min(1).max(400).optional(), lang: z.enum(LANGS).optional(), due: z.iso.date().optional(),
});
const Media = z.strictObject({ action: z.enum(["translate","listen"]), line: z.int().min(-1) });

export async function POST(req: NextRequest, ctx: Context) {
  let cookie: string | undefined;
  const result = await answer(async () => {
    ownSite(req);
    const a = await access(req, ctx);
    const who = { sessionId: a.sessionId, ip: visitorIp(req) };
    const lang = a.mine.lang;
    try {
      if (req.headers.get("content-type")?.startsWith("multipart/form-data")) {
        if (!a.mine.joined || a.r.turn !== a.me || !["ask","date","answer"].includes(a.r.phase)) throw new UserError(409, "Wait for your turn.");
        const audio = await recording(req);
        const heard = await paid(who, "saaras", 1, () => transcribe(audio, { language: lang, ownLetters: true }));
        return { text: heard.text };
      }
      const input = await req.json();
      const media = Media.safeParse(input);
      if (media.success) {
        if (!a.mine.joined) throw new UserError(403, "Join first.");
        const { line, action } = media.data;
        const original = line === -1 ? { text: prompt(a.r), lang: "en-IN" as const } : a.r.lines[line];
        if (!original) throw new UserError(404, "Line unavailable.");
        const t = original.lang === lang ? { text: original.text, warnings: [] } :
          await translated(who, original.text, original.lang, lang);
        if (action === "translate") return { text: t.text, warnings: t.warnings };
        if (!LANGUAGES[lang].voice || t.warnings.length) throw new UserError(422, "Check the original text instead.");
        const clip = await paid(who, "tts", Math.max(.2, t.text.length / 1500), () => speak(t.text, lang));
        return { url: `data:${clip.mime};base64,${Buffer.from(clip.bytes).toString("base64")}` };
      }
      cookie = await changeRoom(a, who.ip, Action.parse(input)) || undefined;
      return { ok: true };
    } catch (err) {
      if (err instanceof z.ZodError || err instanceof SyntaxError) throw err;
      throw explain(err, "Try typing or check the room again.");
    }
  });
  if (!cookie) return result;
  const res = new NextResponse(result.body, { headers: result.headers });
  res.cookies.set("kp_seat", cookie, { httpOnly: true, sameSite: "lax", secure: req.nextUrl.protocol === "https:",
    path: req.nextUrl.pathname, maxAge: 3600 });
  return res;
}
