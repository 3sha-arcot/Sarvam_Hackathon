import type { NextRequest } from "next/server";
import { addDays } from "@/core/dates";
import { taskId } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { getSession } from "@/db/session";
import { findTask, getSnapshot } from "@/db/state";

const plain = (iso: string) => iso.replaceAll("-", "");
/** Commas and line breaks mean something in this format, so they are escaped. */
const words = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** A calendar file for a promised day. It's an all-day note for you: nothing is booked and nobody is told. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/tasks/[id]/calendar">) {
  let file = "";
  const res = await answer(async () => {
    const task = findTask(await getSnapshot((await getSession(req)).id), taskId((await ctx.params).id));
    if (!task.due) throw new UserError(409, "There is no promised day to put in a calendar.");
    file = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kal Pakka//EN", "BEGIN:VEVENT", `UID:${task.id}@kal-pakka`,
      `DTSTAMP:${plain(task.due)}T000000Z`, `DTSTART;VALUE=DATE:${plain(task.due)}`, `DTEND;VALUE=DATE:${plain(addDays(task.due, 1))}`,
      `SUMMARY:${words(`Promised: ${task.title}${task.contactName ? ` (${task.contactName})` : ""}`)}`,
      "TRANSP:TRANSPARENT", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
    return null;
  });
  return res.ok ? new Response(file, { headers: {
    "content-type": "text/calendar; charset=utf-8", "content-disposition": 'attachment; filename="promise.ics"', "cache-control": "no-store",
  } }) : res;
}
