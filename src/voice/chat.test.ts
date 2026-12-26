import { test, expect, vi, afterEach } from "vitest";
import { visitor } from "@/db/testing";
import { getCall } from "@/db/calls";
import { reserveCall } from "@/db/limits";
import { setContactLang } from "@/db/preferences";
import { POST } from "@/app/api/calls/[id]/say/route";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test("an Urdu contact gets an Urdu written response, and only original turns enter the transcript", async () => {
  const me = await visitor();
  const task = (await me.now()).tasks[0];
  await me.done(task.id, false);
  await setContactLang(me.id, task.contactId!, "ur-IN");
  vi.stubEnv("SARVAM_FAKE", "0");
  vi.stubEnv("SARVAM_API_KEY", "mock");
  const { callId, mode } = await reserveCall(me.id, task.id, "203.0.113.22");
  expect(mode).toBe("text");
  const request = vi.fn(async (url: string, init: RequestInit) => {
    const payload = JSON.parse(String(init.body));
    if (url.endsWith("/translate")) {
      expect(payload.model).toBe("sarvam-translate:v1");
      return Response.json({ translated_text: payload.target_language_code === "ur-IN" ? "کب تک؟" :
        payload.input === "جلد" ? "Soon" : "Hello" });
    }
    expect(payload.messages.slice(1)).toEqual([{ role: "assistant", content: "Hello" }, { role: "user", content: "Soon" }]);
    return Response.json({ choices: [{ message: { content: "When?" } }] });
  });
  vi.stubGlobal("fetch", request);
  const res = await me.call(POST, { params: { id: callId }, body: { text: "جلد" } });
  expect(await res.json()).toEqual({ reply: "کب تک؟", ended: false });
  expect(request).toHaveBeenCalledTimes(4);
  expect((await getCall(me.id, callId)).turns.slice(1)).toEqual([
    { who: "contact", text: "جلد" }, { who: "agent", text: "کب تک؟" },
  ]);
});
