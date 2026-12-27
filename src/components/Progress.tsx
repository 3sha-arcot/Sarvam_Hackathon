"use client";
import { useState } from "react";
import type { AppState } from "@/contracts/types";
import { csv, week, type SavedPlan } from "@/core/progress";
import { api } from "./api";
import { useAttempt, useLoaded } from "./hooks";

type Draft = Pick<SavedPlan, "goal" | "target" | "days" | "timing">;
export function Scenarios({ state, draft, restore }: { state: AppState; draft: Draft | null; restore: (p: SavedPlan) => void }) {
  const { data, setData, problem: loadError, load } = useLoaded<SavedPlan[]>("/api/scenarios");
  const [name, setName] = useState("");
  const [notice, tell] = useState("");
  const { busy, problem, attempt } = useAttempt();
  function change(action: "save" | "remove", title: string) {
    tell("");
    void attempt("Saving…", async () => {
      setData(await api("/api/scenarios", { action, name: title, ...(action === "save" && draft) }));
      if (action === "save") setName("");
      tell(action === "save" ? "Scenario saved." : "Scenario removed.");
    });
  }
  return <details className="border-t border-line mt-3 pt-3 text-sm">
    <summary className="cursor-pointer font-bold">Saved scenarios ({data?.length ?? 0})</summary>
    <p className="mt-2 text-soft">Save up to 10 targets and step durations on this board. Restoring recalculates from today. Your what-if settings are included.</p>
    {draft && data && <form className="mt-3 grid gap-2" onSubmit={e => { e.preventDefault(); if (!busy && name.trim()) change("save", name.trim()); }}>
      <label>Scenario name<input className="field mt-1" maxLength={40} required value={name} disabled={!!busy}
        onChange={e => setName(e.target.value)} placeholder="Kitchen before New Year" /></label>
      <button className="button" disabled={!!busy || !name.trim()}>Save scenario</button>
    </form>}
    {!draft && <p className="mt-2">Complete a deadline estimate above to save it.</p>}
    {loadError && <button className="link" onClick={() => void load()}>Retry loading scenarios</button>}
    {data?.map(p => {
      const task = state.tasks.find(t => t.id === p.goal && t.status === "open");
      return <div key={p.name} className="mt-3 border-t border-line pt-2 break-words">
        <strong><bdi>{p.name}</bdi></strong> · <bdi>{task?.title ?? "No longer open"}</bdi>
        <p>Target {p.target} · Finish {p.finish} · Saved {p.savedOn}</p>
        <div className="flex justify-between gap-2">
          {task && <button disabled={!!busy} className="link min-h-11" onClick={() => {
            restore(p); tell("Restored. Check the target and any new steps above.");
          }}>Restore</button>}
          <button className="link min-h-11" disabled={!!busy} onClick={() => {
            if (window.confirm("Remove this saved scenario? Your promises stay unchanged.")) change("remove", p.name);
          }}>Remove</button>
        </div>
      </div>;
    })}
    <p role="status">{busy || problem || notice}</p>
  </details>;
}

type Week = ReturnType<typeof week>;
function card(data: Week) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const c = canvas.getContext("2d")!;
  const ink = "#152a41", paper = "#fffcf5", mint = "#c6e1d8";
  function box(x: number, y: number, w: number, h: number, color: string, r = 0) {
    c.fillStyle = color;
    c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
  }
  function line(text: string, x: number, y: number, size: number, color = ink) {
    c.fillStyle = color; c.font = `bold ${size}px sans-serif`; c.fillText(text, x, y);
  }
  box(0, 0, 1080, 1080, mint);
  box(60, 65, 960, 950, paper, 36);
  box(118, 122, 78, 78, ink, 12);
  box(118, 135, 78, 9, "#ffbf49");
  line("✓", 139, 188, 40, paper);
  line("Kal Pakka", 222, 182, 53);
  line(data.sample ? "SAMPLE WEEK" : "MY WEEK", 690, 175, 31);
  line(data.start + "   →   " + data.end, 120, 294, 40);
  line(String(data.totals.kept), 108, 505, 202);
  line(`of ${data.totals.total} ${data.totals.total === 1 ? "promise" : "promises"} marked kept`, 120, 576, 42);
  box(120, 635, 840, 24, "#dfebe7", 12);
  if (data.totals.kept) box(120, 635, 840 * data.totals.kept / data.totals.total, 24, ink, 12);
  line(data.totals.missed + " missed", 120, 760, 44);
  line(data.totals.pending + " unverified", 525, 760, 44);
  box(120, 834, 840, 2, mint);
  line("Promises made this week", 120, 912, 35);
  line("kal-pakka.vercel.app", 120, 964, 30, "#406156");
  return canvas.toDataURL("image/png");
}

export function Weekly({ state }: { state: AppState }) {
  const data = week(state);
  const [preview, show] = useState<{ key: string; url: string } | null>(null);
  const key = JSON.stringify(data);
  const url = preview?.key === key ? preview.url : null;
  const filename = "kal-pakka-" + data.end;
  const { busy, problem, attempt } = useAttempt();
  async function share() {
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    const files = [new File([blob], filename + ".png", { type: "image/png" })];
    if (!navigator.canShare?.({ files })) throw Error("Download the PNG to share it on this device.");
    try { await navigator.share({ files }); }
    catch (error) { if (!(error instanceof Error && error.name === "AbortError")) throw error; }
  }
  return <div className="mt-3 grid gap-3 border-t border-line pt-3 text-sm">
    <h3 className="font-bold">Last 7 days {data.sample && "· Sample"}</h3>
    <p>{data.start} — {data.end}. Current outcomes for promises made during these dates.</p>
    <p>{data.totals.kept} kept · {data.totals.missed} missed · {data.totals.pending} unverified</p>
    <a className="button-line" download={filename + ".csv"} href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv(data))}>Download weekly CSV</a>
    <button className="button" onClick={() => show({ key, url: card(data) })}>Preview progress card</button>
    {url && <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="w-full rounded-control" src={url} alt="Weekly totals shown above, formatted for sharing" />
      <a className="button-line" download={filename + ".png"} href={url}>Download PNG</a>
      {typeof navigator.share === "function" && <button className="button" disabled={!!busy} onClick={() => void attempt("Opening…", share)}>Share card</button>}
      <p role="status">{busy || problem}</p>
    </>}
  </div>;
}
