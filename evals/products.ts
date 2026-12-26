// Does every Sarvam product we use really answer? One small request to each, all at the same time.
// Run: node --conditions=react-server --env-file=.env.local evals/products.ts [clip.mp4 or clip.m4a]
// Real credits, about ₹5, and about ₹40 more for each minute of the clip if you give one. Only use a clip you may share.
// Voice Agents isn't here, because it needs a browser and a microphone: open the site and press "Call now".
import { readFile } from "node:fs/promises";
import { understand } from "../src/understand/understand.ts";
import { dictate } from "../src/understand/dictate.ts";
import { documentStatus, readParse, startParse } from "../src/understand/document.ts";
import { alike, embed } from "../src/understand/embed.ts";
import { askTeammate, closeTalk, openTalk, readPlan, turnStatus } from "../src/understand/teammate.ts";
import { transcribe } from "../src/understand/transcribe.ts";
import { translate } from "../src/understand/translate.ts";
import { beginTranslation, createTranslation, exportStatus, startExport, translationStatus } from "../src/understand/translate-document.ts";
import { beginDub, createDub, dubFiles, dubStatus } from "../src/voice/dubbing.ts";
import { speak } from "../src/voice/tts.ts";
import { record } from "./record.ts";
import { SCHEDULED } from "../agent/teammate/config.ts";

process.env.SARVAM_FAKE = "0";
const until = async (ready: () => Promise<boolean>, minutes: number) => {
  for (const end = Date.now() + minutes * 60_000; Date.now() < end; await new Promise((r) => setTimeout(r, 4000))) if (await ready()) return;
  throw new Error(`Not ready after ${minutes} minutes`);
};
const must = (ok: boolean, why: string) => { if (!ok) throw new Error(why); };

const picture = new File([await readFile(new URL("./files/quotation.png", import.meta.url))], "quotation.png", { type: "image/png" });
/** What the app sends too: a page. Sarvam can't translate an image. */
const page = new TextEncoder().encode("<!doctype html><html><body><h1>Switch positions</h1><p>The first switch goes next to the fridge. Don't put 2 near the sink.</p></body></html>") as Uint8Array<ArrayBuffer>;
const clip = process.argv[2] ? new Uint8Array(await readFile(process.argv[2])) : null;
const soundOnly = /\.m4a$/i.test(process.argv[2] ?? "");
const spoken = speak("Pehla switch fridge ke paas lagaiye. Cabinet budhvaar tak pakka.", "hi-IN");
spoken.catch(() => {});
const sound = async () => { const { bytes, mime } = await spoken; return new File([bytes], "voice.mp3", { type: mime }); };

const CHECKS: Record<string, () => Promise<string>> = {
  "Bulbul (text to speech)": async () => `${(await spoken).bytes.length} bytes of MP3`,
  "Saaras (speech to text)": async () => { const t = await transcribe(await sound()); must(t.text.length > 10, "It heard nothing"); return t.text; },
  "Prism and Sarvam 105B": async () => {
    const u = await understand({ task: "Kitchen cabinets", lastPromise: null, turns: [{ who: "agent", text: "Kab tak ho jayega?" },
      { who: "contact", text: "Electrician ka kaam baaki hai, uske baad hi lagega" }] });
    must(u.reply === "blocked" && u.stuckWith === "another_worker", `It said ${u.reply}, ${u.stuckWith}`);
    return `${u.reply} ${u.p.toFixed(2)}, waiting for ${u.blockerContact}`;
  },
  "Mayura (translation)": async () => (await translate("The first switch goes next to the fridge.", "en-IN", "kn-IN")).text,
  "Dictate": async () => (await dictate(await sound(), { question: "Switch kahan lagane hain?", words: ["fridge"], language: "hi-IN" })).text,
  "Token Factory (EmbeddingGemma)": async () => {
    const [a, b, c] = await embed(["Kitchen cabinets", "Modular kitchen cupboards", "Trouser stitching"], "compare");
    must(alike(a, b) > alike(a, c), "The same work isn't closer than different work");
    return `same work ${alike(a, b).toFixed(2)}, different work ${alike(a, c).toFixed(2)}`;
  },
  "Document AI (reading)": async () => {
    const id = await startParse(picture, crypto.randomUUID(), "en-IN", "printed");
    await until(async () => { const s = await documentStatus(id); must(!s.failed, `Failed: ${s.code}`); return s.over; }, 3);
    const lines = await readParse(id);
    must(lines.some((l) => /cabinets/i.test(l.text) && l.text.includes("30/12/2026")), "The cabinet line is missing");
    return `${lines.length} lines, ${lines.filter((l) => l.box).length} with a place on the page`;
  },
  "Document AI (translation)": async () => {
    const job = await createTranslation("handover.html", "en-IN", "kn-IN");
    await beginTranslation(job.job_id, job.upload_url, page, "text/html");
    await until(async () => { const s = await translationStatus(job.job_id, "kn-IN"); must(s !== "failed", "It failed"); return s === "ready"; }, 5);
    await startExport(job.job_id, "kn-IN");
    await until(async () => { const s = await exportStatus(job.job_id, "kn-IN"); must(s.export_state !== "Failed", "The export failed"); return Boolean(s.download_url); }, 2);
    return "A file to download";
  },
  "Managed Agents (not Indus Cowork)": async () => {
    const talk = await openTalk();
    try {
      const turn = await askTeammate(talk, SCHEDULED);
      await until(async () => { const { status } = await turnStatus(talk, turn); must(!/fail|cancel|requires/.test(status), `It ended as ${status}`); return status === "completed"; }, 3);
      const plan = await readPlan(talk, turn);
      must(plan.topActions[0]?.taskRef === "switches", "It didn't put the switches first");
      return `${plan.topActions.length} actions, switches first`;
    } finally { await closeTalk(talk); }
  },
  ...(clip && {
    "Content Studio (dubbing)": async () => {
      const job = await createDub("hi-IN", "kn-IN");
      await beginDub(job.id, job.address, clip, soundOnly ? "audio/mp4" : "video/mp4");
      await until(async () => { const { state } = await dubStatus(job.id); must(state !== "failed", "It failed"); return state === "ready"; }, 10);
      await until(async () => (await dubFiles(job.id, "kn-IN")).some((f) => f.type === (soundOnly ? "audio" : "video") && f.state === "ready"), 5);
      return soundOnly ? "Sound to play" : "A video to play";
    },
  }),
};

const rows = await Promise.all(Object.entries(CHECKS).map(async ([name, run]) => {
  const started = Date.now();
  const [ok, said] = await run().then((s) => [true, s] as const, (err: Error) => [false, err.message] as const);
  return { name, ok, said, seconds: (Date.now() - started) / 1000 };
}));
console.log(`| ${new Date().toISOString()} | Works | Seconds | What came back |\n|---|---|---|---|`);
for (const r of rows) console.log(`| ${r.name} | ${r.ok ? "yes" : "NO"} | ${r.seconds.toFixed(1)} | ${r.said.replace(/\s+/g, " ").slice(0, 120)} |`);
if (!clip) console.log("| Content Studio (dubbing) | not run | | Give it a clip |");
if (rows.some((r) => !r.ok)) process.exitCode = 1;
record("products", Object.keys(CHECKS), { rows: rows.map(({ name, ok, seconds, said }) => ({ name, ok, seconds, said: ok || name.startsWith("Managed") ? said : "failed" })) });
