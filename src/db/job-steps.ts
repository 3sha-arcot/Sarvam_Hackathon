// What each kind of job does at Sarvam: how it starts, and how we find out it's finished.
import "server-only";
import type { JobKind, JobState, JobView } from "@/contracts/extras";
import { toLang } from "@/core/languages";
import {
  documentProblem, documentStatus, readExtract, readParse, startExtract, startParse, type Line, type Writing,
} from "@/understand/document";
import { beginMeeting, createMeeting, meetingStatus, readMeeting } from "@/understand/meeting";
import { findMany, fromQuotation, type Found } from "@/understand/multi-draft";
import { beginTranslation, createTranslation, exportStatus, startExport, translationStatus } from "@/understand/translate-document";
import { closeTalk } from "@/understand/teammate";
import { beginDub, createDub, dubFiles, dubStatus } from "@/voice/dubbing";
import { UserError } from "./errors";
import { candidateWrites } from "./inbox";
import { one, type JobData, type Of } from "./items";
import { handoverFile } from "./handover";
import { getSnapshot } from "./state";
import { store, type StoredFile, type Write } from "./store";
import { checkTeammate, startTeammate } from "./teammate";
import type { Visitor } from "./usage";

type Job = Of<"job">;
type FileType = JobView["files"][number]["type"];

export interface Check extends Partial<Pick<JobData, "step" | "problem" | "remote" | "usage" | "tries">> {
  state: JobState;
  writes?: Write[]; // saved together with the new state
  waitMs?: number;
}
interface Steps {
  submit(who: Visitor, job: Job): Promise<Record<string, string>>;
  check(who: Visitor, job: Job): Promise<Check>;
  files(job: Job): FileType[];
  cancel?(job: Job): Promise<unknown>;
  units?(job: Job): number;
  canRepeat: boolean; // Sarvam promises that starting twice with our ID does the work once
  instead: string;
}

async function fileOf(who: Visitor, job: Job): Promise<StoredFile & { name: string }> {
  const source = await one(who.sessionId, "source", job.data.sourceId ?? "");
  const file = await store().getFile(who.sessionId, source.id);
  if (!file) throw new UserError(404, "That file isn't here any more. Please add it again.");
  return { ...file, name: source.data.name };
}
const asFile = (f: StoredFile & { name: string }) => new File([f.bytes], f.name, { type: f.mime });

async function found(who: Visitor, job: Job, list: Found[], more: boolean, partial: boolean): Promise<Check> {
  const writes = await candidateWrites(who, await getSnapshot(who.sessionId), job.data.sourceId!, list);
  return {
    state: partial ? "partial" : "completed", step: null, writes,
    problem: partial ? "Sarvam couldn't read every page, so something may be missing."
      : list.length === 0 ? "We couldn't find a promise in there. You can type it instead."
      : more ? `There was more than we can show. These are the first ${list.length}.` : null,
  };
}

/** Sample mode reads this instead of your file, and the screen says so. */
const SAMPLE_CHAT: Line[] = [
  "Riya: Bhaiya kitchen ka kaam kab tak?", "Carpenter: Cabinet budhvaar tak pakka lag jayega",
  "Electrician: Wiring ka dekhte hain", "Carpenter: Sofa ki delivery shukravaar ko",
].map((text, i) => ({ text, page: 1, box: [0.08, 0.1 + i * 0.12, 0.8, 0.18 + i * 0.12] }));

const NONE = () => [];
const document: Steps = {
  canRepeat: true, instead: "You can type the promise instead.", files: NONE,
  async submit(who, job): Promise<Record<string, string>> {
    if (job.data.sample) return {};
    const file = await fileOf(who, job);
    const writing = (job.data.remote.writing ?? "mixed") as Writing;
    return { id: await startParse(asFile(file), job.id, job.data.language, writing) };
  },
  async check(who, job) {
    const { today } = await getSnapshot(who.sessionId);
    if (job.data.sample) {
      const { found: list } = await findMany(SAMPLE_CHAT, job.data.saidOn, today);
      return found(who, job, list, false, false);
    }
    const s = await documentStatus(job.data.remote.id);
    if (!s.over) return { state: "processing", step: "Reading the pages" };
    if (s.failed) return { state: "failed", step: null, problem: documentProblem(s.code) };
    const { found: list, more } = await findMany(await readParse(job.data.remote.id), job.data.saidOn, today);
    return { ...await found(who, job, list, more, s.partial), usage: s.pages ? { units: s.pages, unit: "page" } : null };
  },
};

const quotation: Steps = {
  ...document,
  async submit(who, job): Promise<Record<string, string>> {
    if (job.data.sample) return {};
    return { id: await startExtract(asFile(await fileOf(who, job)), job.id, job.data.language) };
  },
  async check(who, job) {
    if (job.data.sample) return document.check(who, job);
    const s = await documentStatus(job.data.remote.id);
    if (!s.over) return { state: "processing", step: "Reading the pages" };
    if (s.failed) return { state: "failed", step: null, problem: documentProblem(s.code) };
    const list = await fromQuotation(await readExtract(job.data.remote.id), job.data.saidOn, (await getSnapshot(who.sessionId)).today);
    return { ...await found(who, job, list, false, s.partial), usage: s.pages ? { units: s.pages, unit: "page" } : null };
  },
};

const meeting: Steps = {
  canRepeat: false, instead: "You can type the promises instead.", files: NONE,
  async submit(who, job): Promise<Record<string, string>> {
    if (job.data.sample) return {};
    const file = await fileOf(who, job);
    const id = await createMeeting();
    await beginMeeting(id, file.bytes, file.mime);
    return { id };
  },
  async check(who, job) {
    const { today } = await getSnapshot(who.sessionId);
    if (job.data.sample) {
      const lines = SAMPLE_CHAT.map((l, i): Line => ({
        text: l.text.replace(/^\w+: /, ""), page: null, box: null, startMs: i * 4000, endMs: i * 4000 + 3000, speaker: `Speaker ${(i % 2) + 1}`,
      }));
      return found(who, job, (await findMany(lines, job.data.saidOn, today)).found, false, false);
    }
    const s = await meetingStatus(job.data.remote.id);
    if (s.state === "failed") return { state: "failed", step: null, problem: "Sarvam couldn't hear that recording. Try a clearer one." };
    if (s.state === "working") return { state: "processing", step: "Listening to the recording", waitMs: 5000 };
    const { found: list, more } = await findMany(await readMeeting(job.data.remote.id, s.file!), job.data.saidOn, today);
    return found(who, job, list, more, false);
  },
};

const translate_document: Steps = {
  canRepeat: false, instead: "You can share the translated text instead.", files: () => ["document"],
  async submit(who, job): Promise<Record<string, string>> {
    if (job.data.sample) return {};
    const from = toLang(job.data.remote.from) ?? "hi-IN";
    const file = job.taskId ? await handoverFile(who.sessionId, job.taskId, from) : await fileOf(who, job);
    const made = await createTranslation(file.name, from, job.data.language!);
    await beginTranslation(made.job_id, made.upload_url, file.bytes, file.mime);
    return { id: made.job_id, name: file.name };
  },
  async check(_who, job) {
    if (job.data.sample) return { state: "completed", step: null };
    const { id, exporting } = job.data.remote;
    const to = job.data.language!;
    if (exporting) {
      const e = await exportStatus(id, to);
      if (e.export_state === "Completed") return { state: "completed", step: null };
      if (e.export_state === "Failed") return { state: "failed", step: null, problem: "Sarvam translated it but couldn't make the file." };
      return { state: "processing", step: "Making the file" };
    }
    const s = await translationStatus(id, to);
    if (s === "failed") return { state: "failed", step: null, problem: "Sarvam couldn't translate that document." };
    if (s === "working") return { state: "processing", step: "Translating", waitMs: 5000 };
    await startExport(id, to);
    return { state: "processing", step: "Making the file", remote: { exporting: "yes" } };
  },
};

const dub: Steps = {
  canRepeat: false, instead: "You can share the text or the spoken version instead.",
  files: (job) => {
    const main = job.data.remote.sound === "yes" ? "audio" as const : "video" as const;
    return job.data.remote.subtitles === "no" ? [main] : [main, "subtitles"];
  },
  async submit(who, job): Promise<Record<string, string>> {
    const file = await fileOf(who, job);
    const sound = file.mime.startsWith("audio/") ? "yes" : "no"; // Sarvam gives back what it got: sound for sound
    if (job.data.sample) return { sound };
    const made = await createDub(toLang(job.data.remote.from) ?? "hi-IN", job.data.language!);
    await beginDub(made.id, made.address, file.bytes, file.mime);
    return { id: made.id, sound };
  },
  async check(_who, job) {
    if (job.data.sample) return { state: "completed", step: null };
    const { id, sound } = job.data.remote;
    const main = sound === "yes" ? "audio" : "video";
    const s = await dubStatus(id);
    if (s.state === "failed") return { state: "failed", step: null, problem: "Sarvam couldn't dub that clip. Check that someone speaks clearly in it." };
    if (s.state === "working") return { state: "processing", step: s.step, waitMs: 8000 };
    const files = await dubFiles(id, job.data.language!);
    const is = (type: FileType) => files.find((f) => f.type === type)?.state ?? "working";
    if (is(main) === "failed") return { state: "failed", step: null, problem: `Sarvam dubbed it but couldn't make the ${main}.` };
    if (is(main) === "working" || is("subtitles") === "working") return { state: "processing", step: `Making the ${main}`, waitMs: 5000 };
    return is("subtitles") === "ready" ? { state: "completed", step: null }
      : { state: "partial", step: null, problem: `The ${main} is ready, but its subtitles aren't.`, remote: { subtitles: "no" } };
  },
};

const teammate: Steps = {
  canRepeat: false, instead: "Your board already shows what to do next.", files: NONE,
  submit: startTeammate, check: checkTeammate,
  cancel: async (job) => (job.data.remote.talk ? closeTalk(job.data.remote.talk) : null),
};

export const STEPS: Record<JobKind, Steps> = { document, quotation, meeting, translate_document, dub, teammate };
