// Sets up the hosted teammate on Sarvam Managed Agents. Run it once, not for every visitor or every release.
//   npm run teammate:setup                 makes the agent, saves a version, deploys it, and prints its ID
//   npm run teammate:setup -- schedule     plans one draft-only run a day at 8:00 IST, on made-up data
//   npm run teammate:setup -- remove ID    deletes a schedule (cron ID) or the agent
// It needs SARVAM_AGENT_KEY in .env.local. It never prints the key.
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { FUNCTIONS, NAME, PLAN_FORM, SCHEDULED } from "../agent/teammate/config.ts";
import { send } from "../src/understand/provider.ts";
import { agentApi, agentHeaders } from "../src/understand/teammate.ts";

const [what = "deploy", id] = process.argv.slice(2);
const Made = z.object({ id: z.string() });
const agent = process.env.SARVAM_TEAMMATE_ID;
if (!process.env.SARVAM_AGENT_KEY) throw new Error("Put SARVAM_AGENT_KEY in .env.local first.");

if (what === "deploy") {
  if (agent) throw new Error("SARVAM_TEAMMATE_ID is already set. Remove that agent first, or you will have two.");
  const instructions = await readFile(new URL("../agent/teammate/skill.md", import.meta.url), "utf8");
  const made = await agentApi("/v2/agents", Made, {
    name: NAME, instructions, settings: { version: 1, output_schema: PLAN_FORM, functions: FUNCTIONS, function_timeout_seconds: 600 },
  });
  await agentApi(`/v2/agents/${made.id}/versions`, z.unknown(), { note: "Read-only planner" });
  await agentApi(`/v2/agents/${made.id}/deploy`, z.unknown(), {});
  console.log(`Deployed. Put this in .env.local and in Vercel:\nSARVAM_TEAMMATE_ID=${made.id}`);
} else if (what === "schedule") {
  if (!agent) throw new Error("Set SARVAM_TEAMMATE_ID first.");
  const { data: [channel] } = await agentApi("/v1/channels?type=web", z.object({ data: z.array(Made) }));
  if (!channel) throw new Error("This account has no web channel, so nothing can be scheduled.");
  const cron = await agentApi("/v2/crons", Made, {
    name: "Kal Pakka daily drafts (sample data)", agentId: agent, channelId: channel.id, scheduleSpec: "0 8 * * *",
    timezone: "Asia/Kolkata", promptTemplate: SCHEDULED, deliveryTarget: { channel: "web", address: "default" },
    overlapPolicy: "skip", maxRuntimeSec: 300,
  });
  console.log(`Scheduled for 8:00 IST each day. It costs credits until you remove it:\nnpm run teammate:setup -- remove ${cron.id}`);
} else if (what === "remove" && id) {
  const base = "https://chat.sarvamclaw.sarvam.ai";
  const path = id === agent ? `/v2/agents/${encodeURIComponent(id)}` : `/v2/crons/${encodeURIComponent(id)}`;
  await send("teammate", base + path, { method: "DELETE", headers: agentHeaders(), retries: 0 });
  console.log("Removed.");
} else {
  throw new Error("Use it with nothing, with `schedule`, or with `remove ID`.");
}
