// Helpers for tests. They call the real routes, so cookies and checks are tested too.
import { NextRequest } from "next/server";
import type { AppState, DayMention, Task, Understanding } from "@/contracts/types";
import * as answerRoute from "@/app/api/tasks/[id]/answer/route";
import * as doneRoute from "@/app/api/tasks/[id]/done/route";
import * as unblockRoute from "@/app/api/tasks/[id]/unblock/route";
import * as linkRoute from "@/app/api/tasks/link/route";
import * as sessionRoute from "@/app/api/session/route";
import * as stateRoute from "@/app/api/state/route";
import * as tasksRoute from "@/app/api/tasks/route";
import * as todayRoute from "@/app/api/today/route";

const NO_DAY: DayMention = { word: null, inDays: null, dayOfMonth: null, tense: "unclear" };

/** A made-up `Understanding`, as lane C would return it. */
export const heard = (edit: Partial<Understanding>): Understanding => ({
  reply: "vague", p: 0.95, stuckWith: "contact", stuckP: 0.95, day: NO_DAY, reason: null,
  blockerTitle: null, blockerContact: null, question: null, nudgeOk: null, quote: "Ho jayega", ...edit,
});
export const onDay = (word: string): DayMention => ({ ...NO_DAY, word, tense: "future" });

type Params = Record<string, string | string[]>;
type Handler = (req: NextRequest, ctx: never) => Promise<Response>;

/** One visitor in their own browser. */
export async function visitor() {
  let cookie = "";
  const request = (path: string, body?: unknown) => new NextRequest(`http://localhost/api/${path}`, {
    method: body === undefined ? "GET" : "POST", headers: { cookie },
    ...(body !== undefined && { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  const about = (id: string) => ({ params: Promise.resolve({ id }) });
  const me = {
    start: async (body: unknown = { kind: "story" }) => {
      const res = await sessionRoute.POST(request("session", body));
      cookie = res.headers.get("set-cookie")?.split(";")[0] ?? cookie;
      return res;
    },
    state: () => stateRoute.GET(request("state")),
    jump: (date: string) => todayRoute.POST(request("today", { date })),
    add: (draft: unknown) => tasksRoute.POST(request("tasks", draft)),
    link: (proposal: unknown) => linkRoute.POST(request("tasks/link", proposal)),
    done: (id: string, done: unknown) => doneRoute.POST(request(`tasks/${id}/done`, { done }), about(id)),
    answer: (id: string, text: string) => answerRoute.POST(request(`tasks/${id}/answer`, { text }), about(id)),
    unblock: (id: string) => unblockRoute.POST(request(`tasks/${id}/unblock`, {}), about(id)),
    /** Any other route, called the way a browser would. */
    call: async (handler: Handler, options: { body?: unknown; method?: string; params?: Params; headers?: Record<string, string> } = {}) => {
      const { body, method = body === undefined ? "GET" : "POST", params = {}, headers = {} } = options;
      const req = new NextRequest("http://localhost/api/test", {
        method, headers: { cookie, ...headers }, ...(body !== undefined && { body: body instanceof FormData ? body : JSON.stringify(body) }),
      });
      return handler(req, { params: Promise.resolve(params) } as never);
    },
    now: async (): Promise<AppState> => (await me.state()).json(),
    task: async (title: string): Promise<Task> => (await me.now()).tasks.find((t) => t.title === title)!,
    get id() { return cookie.split("=")[1]; },
  };
  await me.start();
  return me;
}

/** What the planner wants for each task, by title. */
export const planOf = (s: AppState) => Object.fromEntries(s.tasks.map((t) => [t.title, s.plan[t.id]]));
