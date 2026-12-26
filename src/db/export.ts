import "server-only";
import { all } from "./items";
import { safeHtml } from "./handover";
import { getSnapshot } from "./state";
import { hasExtras } from "./store";

/** Approved promises only. Anything still waiting in the inbox is left out. */
export async function summaryHtml(sessionId: string): Promise<string> {
  const s = await getSnapshot(sessionId);
  const evidence = hasExtras() ? await all(sessionId, "evidence") : [];
  const rows = s.tasks.map((t) => {
    const said = s.promises.findLast((p) => p.taskId === t.id);
    const proof = evidence.filter((e) => e.taskId === t.id && e.data.page).map((e) => `page ${e.data.page}`).join(", ");
    return `<tr><td>${safeHtml(t.title)}</td><td>${safeHtml(t.contactName ?? "You")}</td><td>${t.status}</td><td>${t.due ?? "No day"}</td>` +
      `<td>${said ? `“${safeHtml(said.words)}” (${said.saidOn})` : ""}${proof ? `<br>${proof}` : ""}</td><td>${safeHtml(t.answer ?? "")}</td></tr>`;
  });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Kal Pakka</title>
<style>body{font:16px/1.5 system-ui;margin:2rem}table{border-collapse:collapse}td,th{border:1px solid #999;padding:.4rem .6rem;text-align:left;vertical-align:top}</style>
</head><body><h1>Promises, as of ${s.today}</h1>${s.kind === "story" ? "<p><strong>This is made-up sample data.</strong></p>" : ""}
<table><tr><th>Work</th><th>Who</th><th>Status</th><th>Promised for</th><th>Their words</th><th>Your answer</th></tr>${rows.join("")}</table>
</body></html>`;
}
