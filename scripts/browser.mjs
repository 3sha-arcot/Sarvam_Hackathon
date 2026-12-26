// Walks through the whole app in a real browser, in sample mode. It costs nothing and never reaches Sarvam.
// Run: npm run test:browser [-- --shots folder]     needs Google Chrome on this computer
// It also checks every page with axe (accessibility rules) and at three screen sizes.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const PORT = 3230, HOME = `http://localhost:${PORT}`;
const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const at = process.argv.indexOf("--shots");
const NOT_DONE = /not yet|nahi|no,/i;
const shots = at > 0 ? process.argv[at + 1] : null;
if (shots) mkdirSync(shots, { recursive: true });

// No Supabase, so it uses memory. SARVAM_FAKE=1, so nothing is paid for.
const server = spawn("npx", ["next", "dev", "-p", String(PORT)], {
  detached: true, stdio: "ignore",
  env: { ...process.env, SARVAM_FAKE: "1", SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "", SARVAM_API_KEY: "" },
});
const problems = [];
let browser;

/** One visitor, with their own cookie. */
async function visitor(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 900 }, reducedMotion: "reduce", permissions: ["microphone"], ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  page.on("pageerror", (err) => problems.push(`${page.url()}: ${err.message}`));
  page.on("request", (r) => { if (!/^(http:\/\/localhost|ws:\/\/localhost|blob:|data:)/.test(r.url())) problems.push(`Left this computer: ${r.url()}`); });
  return page;
}
const press = (page, name) => page.getByRole("button", { name }).first().click();
const sees = (page, text) => page.getByText(text).first().waitFor();
/** The story opens two days before the promised day. This goes to that day, and says it wasn't done. */
async function dayOfTheCabinets(page) {
  await page.goto(`${HOME}/board`);
  await press(page, /^Jump to/);
  await press(page, NOT_DONE);
  await page.getByRole("button", { name: "Call the carpenter" }).waitFor();
}
const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };

/** Accessibility rules, and nothing wider than the screen. */
async function inspect(page, name) {
  await page.evaluate(AXE);
  const found = await page.evaluate(() => globalThis.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa"] }));
  for (const v of found.violations) problems.push(`${name}: ${v.id}, ${v.nodes.length} times. ${v.nodes[0].html.slice(0, 120)} ${v.nodes[0].any[0]?.message ?? ""}`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 0) problems.push(`${name}: ${wide}px wider than the screen`);
}
/** Types a whole call: opens it, says each line, and waits for what it changed. */
async function talk(page, button, lines) {
  await press(page, button);
  await press(page, "Call now");
  for (const line of lines) {
    const reply = page.getByLabel("Your reply");
    await reply.fill(line);
    await press(page, "Send");
    await page.waitForFunction(() => !document.querySelector("#reply") || document.querySelector("#reply").value === "");
    await page.getByText("Agent is typing").waitFor({ state: "hidden" });
  }
  await page.getByRole("button", { name: "End chat" }).click({ timeout: 1500 }).catch(() => {}); // the agent may have ended it
}
function tone(seconds) { // a clip to "dub": a plain WAV
  const n = 16000 * seconds, b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(8000 * Math.sin(i / 6)), 44 + i * 2);
  return b;
}

const JOURNEYS = {
  async "all locale choices fit a 360px board and preserve direction"(visitor) {
    const page = await visitor({ viewport: { width: 360, height: 850 } });
    await page.goto(HOME + "/board", { waitUntil: "networkidle" });
    await sees(page, "Kitchen cabinets");
    const picker = page.getByRole("combobox").first();
    const values = await picker.locator("option").evaluateAll((os) => os.map((o) => o.value));
    assert.equal(new Set(values).size, 23);
    const paid = [];
    page.on("request", (req) => { if (req.method() === "POST" && req.url().includes("/api/")) paid.push(req.url()); });
    for (const lang of values) {
      const tag = lang === "od-IN" ? "or-IN" : lang;
      const dir = ["ur-IN","ks-IN","sd-IN"].includes(lang) ? "rtl" : "ltr";
      await picker.selectOption(lang);
      await page.waitForFunction(([tag, dir]) => document.documentElement.lang === tag &&
        document.documentElement.dir === dir, [tag, dir], { timeout: 5000 });
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.equal(wide, 0, lang);
      if (dir === "rtl" || ["sat-IN","mni-IN","or-IN"].includes(tag)) {
        await inspect(page, tag);
        await shot(page, "board-" + tag);
      }
    }
    assert.deepEqual(paid, []);
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(await picker.inputValue(), values.at(-1));
  },

  async "the kitchen story ends with you, and your answer can be passed on"(visitor) {
    const page = await visitor();
    await dayOfTheCabinets(page);
    await talk(page, "Call the carpenter", ["Wiring hi nahi hui, main kaise lagaun?", "Electrician ke paas."]);
    await press(page, "Yes, ask the electrician");
    await talk(page, "Call the electrician", ["Switch kahan lagane hain, kisi ne bataya hi nahi.", "Customer ke paas hi."]);
    await press(page, "Yes, that’s me");
    await page.getByLabel("Asli kal: aap").waitFor();
    await shot(page, "asli-kal-aap");
    await page.getByRole("checkbox", { name: /Show only what needs a look/ }).waitFor();
    await inspect(page, "The board, waiting for you");

    await press(page, "Speak my answer"); // the browser plays a beep as the microphone
    const hold = page.getByRole("button", { name: "Hold to speak" });
    await hold.click();
    await page.getByRole("button", { name: /Tap when you/ }).waitFor();
    await page.waitForTimeout(900);
    await page.getByRole("button", { name: /Tap when you/ }).click();
    await sees(page, "Sample draft, not your words");
    await page.getByLabel("Your recording").waitFor();
    await page.getByPlaceholder("Fridge ke paas, do switch").fill("Fridge ke paas, do switch. Sink ke paas mat lagana.");
    await page.reload(); // an answer you haven't sent is still there
    assert.match(await page.getByPlaceholder("Fridge ke paas, do switch").inputValue(), /Sink ke paas mat lagana/);
    await press(page, "Send my answer");
    await press(page, /^Pass it on/);
    await page.getByLabel("Their language").selectOption("kn-IN");
    await press(page, "Translate");
    await sees(page, "Sample: this isn’t a real translation.");
    await press(page, "Make it spoken");
    await sees(page, "Sample: a beep, not a real voice.");
    await page.getByText("Say it yourself, dubbed into").click();
    await page.getByRole("checkbox", { name: /Whoever speaks/ }).check();
    await page.locator('input[accept*="audio/mp4"]').setInputFiles({ name: "me.wav", mimeType: "audio/wav", buffer: tone(2) });
    await page.getByLabel("Your clip").waitFor(); // you hear it before it goes anywhere
    await press(page, "Dub this clip");
    await sees(page, "Sample: your own clip, not dubbed.");
    await page.locator('input[accept="image/png,image/jpeg"]').setInputFiles(new URL("../evals/files/quotation.png", import.meta.url).pathname);
    await sees(page, "You added a photo of the work.");
    await inspect(page, "Passing it on");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
  },

  async "a chat becomes several tasks at once, on your own board"(visitor) {
    const page = await visitor();
    await page.goto(HOME);
    await press(page, "Use it for my own work");
    await sees(page, "Nobody owes you anything yet");
    await page.goto(`${HOME}/inbox`);
    await page.getByText("Pasted chat").click();
    await page.getByLabel("The chat").fill("Electrician: wiring kal tak pakka\nCarpenter: cabinet parso tak pakka");
    const today = await page.evaluate(() => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()));
    await page.getByLabel(/When was it written/).fill(today);
    await press(page, "Find the promises");
    await sees(page, "of these are clear");
    await inspect(page, "The inbox, with things to check");
    const group = page.getByRole("group", { name: "Clear promises" });
    for (const box of await group.getByRole("checkbox").all()) await box.check();
    await press(page, "Save these 2");
    await sees(page, "Everything here is checked.");
    await page.goto(`${HOME}/board`);
    await page.getByRole("heading", { name: "Wiring" }).waitFor();
    await page.goto(`${HOME}/memory`);
    await page.getByRole("textbox").or(page.getByRole("searchbox")).first().fill("wiring");
    await page.locator("button:enabled", { hasText: /^Search$/ }).click();
    await sees(page, "wiring kal tak pakka");
    await page.goto(`${HOME}/board`);
    await press(page, "Listen");
    await page.locator("audio").first().waitFor({ state: "attached" });
  },

  async "two visitors never see each other's board"(visitor) {
    const [a, b] = await Promise.all([visitor(), visitor()]);
    await Promise.all([a, b].map((p) => p.goto(`${HOME}/board`)));
    await Promise.all([a, b].map((p) => p.getByRole("heading", { name: "Kitchen cabinets" }).waitFor()));
    const tasks = await Promise.all([a, b].map((p) => p.evaluate(() => fetch("/api/state").then((r) => r.json()).then((s) => s.tasks[0].id))));
    assert.notEqual(tasks[0], tasks[1]);
    assert.equal(await b.evaluate((id) => fetch(`/api/tasks/${id}/history`).then((r) => r.status), tasks[0]), 404);
  },

  async "a blocked microphone still leaves typing"(visitor) {
    const page = await visitor();
    await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError")); });
    await page.goto(`${HOME}/board`);
    await press(page, "Add a promise");
    await press(page, "Hold to speak");
    await sees(page, "The microphone is blocked. You can type it instead.");
  },

  async "a broken photo is refused, and typing still works"(visitor) {
    const page = await visitor();
    await page.goto(`${HOME}/inbox`);
    await page.getByRole("checkbox").first().check();
    await page.locator('input[type="file"]').first().setInputFiles({ name: "a.png", mimeType: "image/png", buffer: Buffer.from("not a picture") });
    const send = page.getByRole("button", { name: /Read|Find|Look/ }).first();
    if (await send.isEnabled().catch(() => false)) await send.click();
    await page.getByRole("alert").first().waitFor();
    await page.getByText("Pasted chat").click();
    await page.getByLabel("The chat").waitFor();
  },

  async "you finish a task yourself, on the day it's due"(visitor) {
    const page = await visitor();
    await page.goto(`${HOME}/board`);
    await press(page, /^Jump to/);
    await press(page, "Yes, it’s done");
    await page.waitForFunction(() => fetch("/api/state").then((r) => r.json()).then((s) => s.tasks.some((t) => t.status === "done")));
  },

  async "the game opens a call"(visitor) {
    const page = await visitor();
    await page.goto(`${HOME}/game`);
    await inspect(page, "The game");
    await shot(page, "game");
    await page.getByRole("main").getByRole("button").first().click();
    await page.getByRole("button", { name: "Call now" }).waitFor();
  },

  async "it can be used with only a keyboard"(visitor) {
    const page = await visitor();
    await dayOfTheCabinets(page);
    const call = page.getByRole("button", { name: "Call the carpenter" });
    await call.waitFor();
    for (let i = 0; i < 20 && !(await call.evaluate((b) => b === document.activeElement)); i++) await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    assert.ok(await dialog.evaluate((d) => d.contains(document.activeElement)), "The keyboard isn't inside the window that opened");
    await page.getByRole("button", { name: "Close" }).first().click();
  },

  async "the calendar on the first page tears, with and without motion"(visitor) {
    for (const reducedMotion of ["reduce", "no-preference"]) {
      const page = await visitor({ reducedMotion });
      await page.goto(HOME, { waitUntil: "networkidle" });
      await sees(page, "“Kal,” says the carpenter.");
      await press(page, "Tear off a page");
      await sees(page, "“Jaldi” isn’t a day either.");
      await press(page, "Tear off a page");
      await sees(page, "He’s stuck, because the wiring isn’t done.");
      assert.equal(await page.getByRole("button", { name: "Stop the pages" }).count(), 0, "It still turns by itself after you took over");
    }
  },

  async "the home page can be read without scripts"(visitor) {
    const page = await visitor({ javaScriptEnabled: false });
    await page.goto(HOME);
    await page.getByRole("heading", { level: 1 }).waitFor();
    await page.getByRole("heading", { name: "The thread ends at you" }).waitFor();
    assert.equal(await page.getByRole("link", { name: "See the kitchen story" }).first().getAttribute("href"), "/board");
  },

  async "the paper and the languages on the home page answer to a keyboard"(visitor) {
    const page = await visitor();
    await page.goto(HOME, { waitUntil: "networkidle" });
    await page.getByRole("radio", { name: /Kitchen cabinets/ }).focus();
    await page.keyboard.press("ArrowDown");
    await sees(page, "You still say yes before it goes on your board.");
    await page.getByRole("radio", { name: "हिन्दी" }).focus();
    await page.keyboard.press("ArrowDown");
    await sees(page, "The first switch goes next to the fridge.");
  },

  async "you can go anywhere from the keyboard"(visitor) {
    const page = await visitor();
    await page.goto(`${HOME}/board`, { waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    const box = page.getByRole("dialog", { name: "Go anywhere" });
    await box.waitFor();
    await inspect(page, "The list of places");
    await page.keyboard.type("bahana");
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/game$/);
    await page.getByRole("heading", { level: 1, name: "Bahana Challenge" }).waitFor();
    await page.keyboard.press("Control+k");
    await page.getByRole("dialog", { name: "Go anywhere" }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("dialog", { name: "Go anywhere" }).waitFor({ state: "hidden" });
  },

  async "the map shows the same chain, and works from the keyboard"(visitor) {
    const page = await visitor();
    await dayOfTheCabinets(page);
    await talk(page, "Call the carpenter", ["Wiring hi nahi hui, main kaise lagaun?", "Electrician ke paas."]);
    await press(page, "Yes, ask the electrician");
    await page.getByRole("button", { name: "Call the electrician" }).waitFor();
    await page.getByRole("group", { name: "How to see it" }).getByRole("button", { name: "Map" }).click();
    const map = page.getByRole("region", { name: "Map of who waits for whom" });
    await map.waitFor();
    await inspect(page, "The map");
    await shot(page, "map");
    const chosen = map.locator('button[aria-pressed="true"]');
    const before = await chosen.getAttribute("id");
    await chosen.focus();
    await page.keyboard.press("ArrowUp"); // from the wiring to the cabinets that wait for it
    assert.notEqual(await chosen.getAttribute("id"), before);
  },

  async "the reveal plays on a phone, and the tabs and the answer box stay where they are"(visitor) {
    const page = await visitor({ viewport: { width: 390, height: 844 }, reducedMotion: "no-preference" });
    await dayOfTheCabinets(page);
    await talk(page, "Call the carpenter", ["Wiring hi nahi hui, main kaise lagaun?", "Electrician ke paas."]);
    await press(page, "Yes, ask the electrician");
    await talk(page, "Call the electrician", ["Switch kahan lagane hain, kisi ne bataya hi nahi.", "Customer ke paas hi."]);
    await press(page, "Yes, that’s me");
    await page.locator(".spotlight").waitFor({ state: "attached" });
    assert.equal(await page.getByRole("navigation", { name: "Main" }).evaluate((n) => Math.round(innerHeight - n.getBoundingClientRect().bottom)), 0, "The tabs left the bottom of the screen");
    const box = page.getByPlaceholder("Fridge ke paas, do switch");
    await box.fill("Fridge ke paas"); // you never have to wait for it
    await page.locator(".spotlight").waitFor({ state: "detached" });
    assert.equal(await box.inputValue(), "Fridge ke paas");
  },

  async "how it looks is remembered, with no flash of the other theme"(visitor) {
    const page = await visitor();
    await page.goto(`${HOME}/help`, { waitUntil: "networkidle" });
    await page.getByRole("radio", { name: "Night" }).check({ force: true });
    await page.goto(HOME, { waitUntil: "commit" });
    await page.waitForFunction(() => document.body);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
  },

  async "nothing is wider than the screen, from 320 to 1920px"(visitor) {
    const page = await visitor();
    await dayOfTheCabinets(page);
    for (const path of ["/", "/board", "/inbox", "/memory", "/help", "/game"]) {
      await page.goto(HOME + path, { waitUntil: "networkidle" });
      for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(120);
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (wide > 0) problems.push(`${path} at ${width}px: ${wide}px wider than the screen`);
        if (width === 320) await shot(page, `${path.slice(1) || "home"}-320-light`);
      }
    }
  },

  ...Object.fromEntries([["light", 360], ["light", 768], ["light", 1440], ["dark", 360]].map(([colorScheme, width]) => [
    `every page fits and can be read at ${width}px, ${colorScheme}`, async (visitor) => {
      const page = await visitor({ colorScheme, viewport: { width, height: 900 } });
      await dayOfTheCabinets(page);
      for (const path of ["/", "/board", "/inbox", "/memory", "/help", "/game"]) {
        await page.goto(HOME + path, { waitUntil: "networkidle" });
        await inspect(page, `${path} at ${width}px, ${colorScheme}`);
        await shot(page, `${path.slice(1) || "home"}-${width}-${colorScheme}`);
      }
    },
  ])),
};

let failed = 0;
try {
  for (let i = 0; !(await fetch(HOME).then((r) => r.ok, () => false)); i++) {
    if (i > 60) throw new Error("The app didn't start");
    await new Promise((r) => setTimeout(r, 500));
  }
  browser = await chromium.launch({ channel: "chrome", args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
  const only = process.env.ONLY;
  // Bound concurrent tabs so cold Next.js compilation cannot starve microphone and navigation checks.
  const journeys = Object.entries(JOURNEYS).filter(([name]) => !only || new RegExp(only).test(name));
  async function run([name, walk]) {
    const started = Date.now();
    const pages = [];
    const error = await walk(async (o) => { const p = await visitor(o); pages.push(p); return p; }).then(() => null, (err) => err);
    if (error && pages[0]) error.message += `\nOn screen: ${(await pages[0].locator("body").innerText().catch(() => "")).replace(/\s+/g, " ").slice(-700)}`;
    if (error) failed++;
    console.log(`${error ? "FAIL" : "PASS"}  ${name} (${((Date.now() - started) / 1000).toFixed(1)}s)${error ? `\n      ${error.message.split("\n").filter((l) => !/Call log/.test(l)).slice(0, 9).join("\n      ")}` : ""}`);
    await Promise.all(pages.map((p) => p.context().close()));
  }
  while (journeys.length) await Promise.all(journeys.splice(0, 3).map(run));
} finally {
  await browser?.close();
  try { process.kill(-server.pid); } catch { /* it had already stopped */ }
}
for (const p of new Set(problems)) console.log(`PROBLEM  ${p}`);
process.exitCode = failed || problems.length ? 1 : 0;
