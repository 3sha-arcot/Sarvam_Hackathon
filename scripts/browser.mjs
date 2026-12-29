// Walks through the whole app in a real browser, in sample mode. It costs nothing and never reaches Sarvam.
// Run: npm run test:browser [-- --shots folder]     needs Google Chrome on this computer
// ONLY=words runs the tests whose name has those words. TABS=1 is for a busy computer; it runs 3 at a time otherwise.
// EVERY_LANGUAGE=1 reads the pages in all of them, not only in Tamil and Urdu.
// It also checks every page with axe (accessibility rules) and at three screen sizes.
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { NAMES } from "./words/names.mjs";

const PORT = 3230, HOME = `http://localhost:${PORT}`;
const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const at = process.argv.indexOf("--shots");
const NOT_DONE = /not yet|nahi|no,/i;
const shots = at > 0 ? process.argv[at + 1] : null;
if (shots) mkdirSync(shots, { recursive: true });

// No Supabase, so it uses memory. SARVAM_FAKE=1, so nothing is paid for.
const server = spawn("npx", ["next", "dev", "-p", String(PORT)], {
  detached: true, stdio: "ignore",
  env: { ...process.env, REPLY_LINKS: "1", ACCOUNTS: "1", TELEGRAM_BOT_TOKEN: "", TELEGRAM_WEBHOOK_SECRET: "", SARVAM_FAKE: "1", SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "", SARVAM_API_KEY: "" },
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
/** Words still in Roman letters, in the text and in what a screen reader says. */
const IN_LATIN = (names) => {
  const said = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), out = "script,style,noscript,code,option,nextjs-portal,[translate=no]";
  for (let n; (n = walk.nextNode());) if (!n.parentElement.closest(out)) said.push(n.nodeValue.trim());
  for (const e of document.querySelectorAll("[aria-label],[title],[placeholder],[alt]")) if (!e.closest(out)) for (const a of ["aria-label", "title", "placeholder", "alt"]) said.push(e.getAttribute(a) ?? "");
  return [...new Set(said)].filter((t) => /[A-Za-z]{2,}/.test(t.replace(new RegExp(names, "g"), ""))).map((t) => t.slice(0, 140));
};
const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };

/** Accessibility rules, and nothing wider than the screen. */
async function inspect(page, name) {
  // A button that is still fading in has colours nobody gets to read, so let fades end first.
  await page.evaluate(() => Promise.race([Promise.allSettled(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished)), new Promise((r) => setTimeout(r, 1500))]).then(() => {}));
  await page.evaluate(AXE);
  const found = await page.evaluate(() => globalThis.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa"] }));
  for (const v of found.violations) problems.push(`${name}: ${v.id}, ${v.nodes.length} times. ${v.nodes[0].html.slice(0, 120)} ${v.nodes[0].any[0]?.message ?? ""}`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 0) problems.push(`${name}: ${wide}px wider than the screen`);
}
/** Types a whole call: opens it, says each line, and waits for what it changed. */
async function talk(page, button, lines) {
  await press(page, button);
  await press(page, "Type instead");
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

/** Pakku, the calendar pet. Its name in the page starts with what it's called. */
const petOn = (page) => page.getByRole("button", { name: /^Pakku\./ });
const moodOf = (page) => petOn(page).locator("[data-mood]").getAttribute("data-mood");
const keptBy = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("kal-pakka-pet") ?? "{}"));

const JOURNEYS = {
  async "the kitchen offers a recorded run when calls are capped"(visitor) {
    const page = await visitor();
    await dayOfTheCabinets(page);
    await press(page, "Call the carpenter");
    const dialog = page.getByRole("dialog");
    const watch = dialog.getByRole("link", { name: "Watch a recorded run" });
    await dialog.waitFor();
    assert.equal(await watch.isVisible(), false);
    await page.route("**/api/calls", route => route.fulfill({ status: 429, json: { error: "Daily limit reached." } }));
    await press(page, "Type instead");
    await watch.waitFor();
    assert.equal(await watch.getAttribute("href"), "/#recorded");
    assert.equal(await watch.getAttribute("target"), "_blank");
  },

  async "Panchayat recovers a stalled opening without creating another room"(visitor) {
    const page = await visitor();
    await page.goto(HOME + "/room");
    let creations = 0, stalled = true;
    page.on("request", req => {
      if (req.method() === "POST" && req.url() === HOME + "/api/room") creations++;
    });
    await page.route("**/api/room/*", route => {
      if (!stalled) return route.continue();
      // Leave the read unanswered until the room's own deadline expires.
    });
    await press(page, "Sabko bulao");
    const retry = page.getByRole("button", { name: "Try again" });
    await retry.waitFor({ timeout: 20000 });
    stalled = false;
    await retry.click();
    await page.getByLabel("Carpenter invite").waitFor();
    assert.equal(creations, 1);
    await page.route("**/api/room/*", route => route.abort(), { times: 1 });
    await retry.waitFor();
    assert.ok(await page.getByLabel("Carpenter invite").isVisible());
    await retry.waitFor({ state: "hidden" });
  },

  async "Panchayat settles a shared date on two phones only after approval"(visitor) {
    const host = await visitor({ viewport: { width: 390, height: 844 } });
    const guest = await visitor({ viewport: { width: 360, height: 800 } });
    await host.goto(HOME + "/room");
    const work = host.getByLabel("Work to settle");
    await work.selectOption({ label: "Kitchen cabinets" });
    await press(host, "Sabko bulao");
    const link = await host.getByLabel("Carpenter invite").inputValue();
    await guest.goto(link);
    await press(guest, "Join room");
    await guest.getByLabel("Your reply").fill("Ready to set a day");
    await press(guest, "Send reply");
    await guest.getByLabel("Confirm your day").fill("2027-01-02");
    await guest.getByLabel("Your reply").fill("January 2 pakka");
    await press(guest, "Send reply");
    await sees(host, "January 2 pakka");
    const task = () => host.evaluate(() => fetch("/api/state").then(r => r.json()).then(s => s.tasks[0]));
    assert.equal((await task()).calls, 1);
    assert.equal((await task()).due, "2026-12-30");
    await shot(host, "room-host");
    await inspect(guest, "Room guest");
    await press(host, "Confirm and save dates");
    await sees(guest, "Dates saved.");
    assert.equal((await task()).due, "2027-01-02");
  },
  async "Panchayat shows no error while someone is joining"(visitor) {
    const host = await visitor(), guest = await visitor(), stranger = await visitor();
    await host.goto(HOME + "/room");
    await press(host, "Sabko bulao");
    // The seat is taken before the guest's browser hears so, and a check sent in between is refused.
    let joining = false, refused = 0;
    await guest.route("**/api/room/*", async (r) => {
      if (r.request().method() === "GET") return joining ? (refused++, r.fulfill({ status: 403, json: { error: "This seat belongs to another browser." } })) : r.continue();
      joining = true;
      const response = await r.fetch();
      await new Promise((done) => setTimeout(done, 2500));
      joining = false;
      await r.fulfill({ response });
    });
    await guest.goto(await host.getByLabel("Carpenter invite").inputValue());
    const join = guest.getByRole("button", { name: "Join room" });
    await join.waitFor();
    await guest.evaluate(() => new MutationObserver(() => { window.flashed ||= document.body.innerText.includes("another browser"); }).observe(document.body, { childList: true, subtree: true, characterData: true }));
    await join.click();
    await guest.getByLabel("Your reply").waitFor();
    assert.ok(refused > 0, "no check was sent while joining");
    assert.ok(!(await guest.evaluate(() => window.flashed)), "an error showed while joining");
    await stranger.goto(guest.url());
    await sees(stranger, "This seat belongs to another browser.");
  },
  async "Panchayat solo samples walk the kitchen chain"(visitor) {
    const page = await visitor();
    await page.goto(HOME + "/room");
    await press(page, "Sabko bulao");
    await press(page, "Play sample Carpenter");
    await press(page, "Play sample Electrician");
    await page.getByLabel("Your reply").fill("Beside the fridge");
    await press(page, "Send reply");
    await press(page, "Play sample Electrician");
    await press(page, "Play sample Carpenter");
    await press(page, "Big screen");
    await sees(page, "Pakka Patra");
    await shot(page, "room-report");
    await press(page, "Host controls");
    await press(page, "Confirm sample");
    await sees(page, "Sample confirmed.");
  },
  async "Sarvam pipeline explains each workflow without running paid actions"(visitor) {
    const page = await visitor({ viewport: { width: 1150, height: 980 } });
    const writes = [];
    page.on("request", r => { if (r.url().includes("/api/") && r.method() !== "GET") writes.push(r.url()); });
    await page.goto(`${HOME}/pipeline`);
    await sees(page, "Site mode · Sample mode");
    const demo = page.getByRole("region", { name: "Reply simulator" });
    await demo.getByText("Ask who needs to finish the wiring.").waitFor();
    await press(page, "Kal tak pakka");
    await sees(page, "2026-12-24");
    await shot(page, "pipeline");
    await inspect(page, "Sarvam walkthrough");
    const slider = demo.getByRole("slider");
    for (let i = 0; i < 15; i++) await slider.press("ArrowLeft");
    await sees(page, "2026-12-24");
    await slider.press("ArrowLeft");
    await sees(page, "Ask you to check the reply");
    await slider.press("Home");
    await press(page, "Dobara call mat karna");
    await sees(page, "Stop calling this contact");
    await page.setViewportSize({ width: 360, height: 800 });
    await inspect(page, "Mobile reply simulator");
    const select = page.getByLabel("Explore a feature");
    assert.equal(await select.locator("option").count(), 8);
    for (let i = 0; i < 8; i++) {
      await select.selectOption(String(i));
      const sources = await page.locator('main ol a').evaluateAll(links => links.map(a => a.href));
      assert.ok(sources.length >= 3);
      for (const source of sources) {
        assert.ok(source.includes("/blob/main/src/"));
        assert.ok(readFileSync("src/" + source.split("/blob/main/src/")[1]).length > 0);
      }
    }
    await inspect(page, "Mobile sharing workflow");
    await press(page, "Try the call simulator");
    await demo.waitFor();
    assert.deepEqual(writes, []);
  },
  async "a worker can counter a proposed date before the owner approves it"(visitor) {
    const owner = await visitor();
    await dayOfTheCabinets(owner);
    const panel = owner.getByRole("region", { name: "Project recovery" });
    await panel.getByText("Can I still meet my deadline?").click();
    await panel.getByLabel("Target date").fill("2027-01-03");
    await panel.getByRole("spinbutton").fill("2");
    await panel.getByRole("button", { name: /Suggest 1 Jan 2027/ }).click();
    assert.equal(await owner.getByLabel(/Suggest a finish date/).inputValue(), "2027-01-01");
    await press(owner, "Make the message");
    const message = await owner.getByRole("dialog").locator("p.sheet").innerText();
    const link = message.match(/http\S+\/r\/\S+/)[0];
    await press(owner, "Close");
    const worker = await visitor({ viewport: { width: 360, height: 800 } });
    await worker.goto(link, { waitUntil: "networkidle" });
    await worker.getByText("They asked if Friday 1 January is possible.").waitFor();
    assert.equal(await worker.getByRole("button", { name: /Send my promise/ }).count(), 0); // nothing is chosen for them
    await worker.getByRole("button", { name: /2 Jan/ }).click();
    await worker.getByText("My promise: this will be done by Saturday 2 January.").waitFor();
    await worker.getByRole("radio", { name: /I need an answer from you/ }).check();
    await worker.getByLabel(/What do you need/).fill("Handle kaunsa lagana hai?");
    await inspect(worker, "Offer a different date");
    await shot(worker, "counter");
    await worker.getByRole("button", { name: /Send my promise/ }).click();
    await worker.getByText("Thank you, your answer is in.").waitFor();
    await owner.getByRole("heading", { name: "They answered" }).waitFor({ timeout: 30000 });
    const due = () => owner.evaluate(() => fetch("/api/state").then(r => r.json()).then(s => s.tasks[0].due));
    assert.equal(await due(), null);
    await press(owner, "Check it");
    await press(owner, "Yes, that’s what they meant");
    await owner.waitForFunction(() => fetch("/api/state").then(r => r.json()).then(s => s.tasks[0].due === "2027-01-02"));
    await owner.getByRole("dialog").getByRole("button", { name: /Back/ }).click();
    await owner.getByText("They gave a day, but something may be in the way.").waitFor();
    await shot(owner, "still-needs");
    await press(owner, "Add it to my board");
    await inspect(owner, "Adding what they still need");
    assert.equal(await owner.getByLabel("What do they need to know from you?").inputValue(), "Handle kaunsa lagana hai?");
    await owner.getByRole("dialog").getByRole("button", { name: "Add it to my board" }).click();
    await owner.getByLabel("Asli kal: aap").getByText("Handle kaunsa lagana hai?").waitFor(); // days before the promise, not after it
    const board = await owner.evaluate(() => fetch("/api/state").then(r => r.json()));
    assert.ok(board.today < "2027-01-02" && board.tasks[0].due === "2027-01-02" && board.tasks[0].blockedBy);
  },
  async "Pakku answers whole board questions and links the evidence"(visitor) {
    const page = await visitor({ viewport: { width: 390, height: 844 } });
    await dayOfTheCabinets(page);
    const panel = page.getByRole("region", { name: "Project recovery" });
    await panel.locator("summary").filter({ hasText: "Ask Pakku" }).click();
    await panel.getByLabel(/Question about Kitchen cabinets/).fill("Mere saare kaam mein sabse bada blocker kaun hai?");
    await panel.getByRole("button", { name: "Ask Pakku", exact: true }).last().click();
    await sees(page, "No single blocker found");
    await panel.getByRole("button", { name: "No date?", exact: true }).click();
    await sees(page, "Without a confirmed date: 1.");
    await panel.getByRole("button", { name: /Listen to Pakku/ }).click();
    await panel.getByText(/Sample audio/).waitFor();
    await panel.getByText("Related tasks (1)").click();
    const task = panel.getByRole("button", { name: /Kitchen cabinets ·/ });
    await task.evaluate(el => el.scrollIntoView({ block: "center" }));
    await shot(page, "pakku-board");
    await task.click();
    await page.waitForFunction(() => {
      const rect = document.querySelector('[id^="task-"]')?.getBoundingClientRect();
      return rect && rect.bottom > 0 && rect.top < innerHeight;
    });
  },

  async "a deadline estimate never changes the promised date"(visitor) {
    const page = await visitor({ viewport: { width: 360, height: 800 } });
    await dayOfTheCabinets(page);
    const panel = page.getByRole("region", { name: "Project recovery" });
    await panel.getByText("Can I still meet my deadline?").click();
    await panel.getByLabel("Target date").fill("2027-01-01");
    await panel.getByRole("spinbutton").fill("3");
    await panel.getByText(/At risk/).waitFor();
    await panel.getByText("What if I change the timing?").click();
    await panel.getByLabel(/Start delay in days/).press("ArrowRight");
    await panel.getByText(/Saved scenarios/).click();
    await panel.getByLabel("Scenario name").fill("Winter");
    await press(page, "Save scenario");
    await panel.getByText("Scenario saved.").waitFor();
    await page.reload();
    await panel.getByText(/Saved scenarios/).click();
    await press(page, "Restore");
    assert.equal(await panel.getByRole("spinbutton").inputValue(), "3");
    assert.equal(await panel.getByLabel("Target date").inputValue(), "2027-01-01");
    await panel.getByRole("button", { name: "Suggest a recovery plan" }).click();
    await panel.getByText("Sample suggestion").waitFor();
    await panel.getByText(/from 3 to 2 days/).waitFor();
    await panel.getByText("What if I change the timing?").click();
    assert.equal(await panel.getByLabel(/Start delay in days/).inputValue(), "3");
    await panel.getByText("4 days late").waitFor();
    await panel.getByText("Both changes").scrollIntoViewIfNeeded();
    await shot(page, "what-if");
    await panel.getByText("What if I change the timing?").click();
    await panel.locator("summary").filter({ hasText: "Ask Pakku" }).click();
    await panel.getByLabel(/Question about Kitchen cabinets/).fill("Kab tak ready hoga?");
    await panel.getByRole("button", { name: "Ask Pakku", exact: true }).last().click();
    await panel.getByText(/Your estimate finishes on/).waitFor();
    await panel.getByRole("button", { name: /Listen to Pakku/ }).click();
    await panel.getByText(/Sample audio/).waitFor();
    await panel.getByRole("button", { name: "Why at risk?" }).click();
    await panel.getByRole("button", { name: "Why at risk?" }).evaluate(el => el.scrollIntoView({ block: "center" }));
    await shot(page, "ask-pakku");
    await panel.getByText("My Kal report").click();
    await press(page, "Preview progress card");
    for (const [label, ext] of [["Download weekly CSV", ".csv"], ["Download PNG", ".png"]]) {
      const download = page.waitForEvent("download");
      await panel.getByRole("link", { name: label }).click();
      const file = await download;
      assert.ok(file.suggestedFilename().endsWith(ext));
      if (shots) await file.saveAs(shots + "/week" + ext);
    }
    await inspect(page, "Deadline calculator and progress at 360px");
    await panel.scrollIntoViewIfNeeded();
    await panel.getByText("Sample suggestion").scrollIntoViewIfNeeded();
    await shot(page, "deadline");
    await panel.getByRole("spinbutton").fill("2");
    assert.equal(await panel.getByText("Sample suggestion").count(), 0);
    assert.equal(await page.evaluate(() => fetch("/api/state").then(r => r.json()).then(s => s.tasks[0].due)), null);
  },
  async "a link lets the other person answer, and nothing changes until you check it"(visitor) {
    const owner = await visitor({ viewport: { width: 1360, height: 860 } });
    await dayOfTheCabinets(owner);
    await owner.getByRole("button", { name: /^Or ask by link/ }).click();
    await inspect(owner, "Asking before a link");
    await press(owner, "Make the message");
    const message = await owner.getByRole("dialog").locator("p.sheet").innerText();
    const link = message.match(/http\S+\/r\/\S+/)[0];
    await inspect(owner, "The message to send");
    assert.match(await owner.getByRole("link", { name: "Open WhatsApp" }).getAttribute("href"), /^https:\/\/wa\.me\/\?text=/);
    await owner.locator("summary").filter({ hasText: "Scan to reply on another phone" }).click();
    await owner.locator("details[open] svg").first().waitFor();
    await shot(owner, "reply-link");
    await press(owner, "Close");

    const carpenter = await visitor({ viewport: { width: 360, height: 800 }, permissions: ["microphone"] });
    await carpenter.goto(link, { waitUntil: "networkidle" });
    await carpenter.getByRole("heading", { name: "Kitchen cabinets" }).waitFor();
    await inspect(carpenter, "The reply page");
    await shot(carpenter, "reply-page");
    await carpenter.getByRole("button", { name: /\(27s\)/ }).click(); // by voice: record, stop, agree, read it over, send
    await carpenter.waitForTimeout(1200);
    await carpenter.getByRole("button", { name: "रोकें" }).click();
    await carpenter.getByRole("button", { name: /Sarvam/ }).click();
    await carpenter.waitForFunction(() => document.querySelector("#answer").value.length > 0);
    await carpenter.locator("#answer").fill("Parso tak ho jayega pakka");
    await carpenter.getByRole("button", { name: /Send/ }).click();
    await carpenter.getByText("Thank you, your answer is in.").waitFor();

    // Keep the board open. No reload or focus event should be needed.
    await owner.getByRole("heading", { name: "They answered" }).waitFor({ timeout: 25000 });
    assert.equal(await owner.evaluate(() => fetch("/api/state").then((r) => r.json()).then((s) => s.tasks.find((t) => t.title === "Kitchen cabinets").due)), null);
    await owner.getByRole("button", { name: /Translation · English/ }).click();
    await owner.getByText(/Sample story · Translation/).waitFor();
    await owner.getByText("“Parso tak ho jayega pakka”").waitFor();
    await shot(owner, "reply-answered");
    await press(owner, "Check it");
    await inspect(owner, "Checking an answer");
    await shot(owner, "reply-check");
    await press(owner, "Yes, that’s what they meant");
    await owner.waitForFunction(() => fetch("/api/state").then((r) => r.json()).then((s) => !!s.tasks.find((t) => t.title === "Kitchen cabinets").due));
  },
  // There's no database here, so "Google" is one made-up account. Every visitor who signs in is the same person.
  async "signing in keeps your board and Pakku on another device"(visitor) {
    const phone = await visitor({ viewport: { width: 1360, height: 860 } });
    await phone.goto(`${HOME}/pet`, { waitUntil: "networkidle" });
    await petOn(phone).press("n");
    await phone.keyboard.type("Paani ka tank 40 min");
    await phone.keyboard.press("Enter");
    await phone.getByRole("link", { name: "Sign in" }).click();
    await phone.getByText("Who said kal?").waitFor();
    await phone.getByRole("link", { name: /^Your account/ }).waitFor();
    await press(phone, "Add a promise");
    await phone.getByPlaceholder(/budhvaar tak pakka/).fill("Tailor: blouse parso tak pakka");
    await press(phone, "Read it");
    await phone.getByLabel("The work").fill("Blouse");
    await phone.getByLabel("Who promised it").fill("Tailor");
    await press(phone, "Yes, save it");
    await phone.getByRole("dialog").waitFor({ state: "hidden" });
    await phone.goto(`${HOME}/pet`, { waitUntil: "networkidle" });
    await phone.waitForFunction(() => fetch("/api/account").then((r) => r.json()).then((a) => a.user?.pet?.reminders.length === 1));

    const laptop = await visitor({ viewport: { width: 1360, height: 860 } });
    await laptop.goto(`${HOME}/pet`, { waitUntil: "networkidle" });
    assert.equal((await keptBy(laptop)).reminders?.length ?? 0, 0);
    await laptop.getByRole("link", { name: "Sign in" }).click();
    await laptop.getByText("Blouse").first().waitFor(); // the same board
    await laptop.goto(`${HOME}/pet`, { waitUntil: "networkidle" });
    await laptop.waitForFunction(() => JSON.parse(localStorage.getItem("kal-pakka-pet") ?? "{}").reminders?.[0]?.text === "Paani ka tank");

    await laptop.goto(`${HOME}/help`, { waitUntil: "networkidle" });
    await inspect(laptop, "Settings, signed in");
    await shot(laptop, "signed-in");
    await press(laptop, "Sign out");
    await laptop.getByRole("link", { name: "Sign in" }).waitFor();
    assert.equal((await keptBy(laptop)).reminders.length, 0); // it didn't stay behind

    await phone.goto(`${HOME}/help`, { waitUntil: "networkidle" });
    await press(phone, "Delete my account");
    await phone.getByRole("dialog").getByRole("button", { name: "Delete my account" }).click();
    await phone.getByRole("link", { name: "Sign in" }).waitFor();
  },
  async "Pakku's face follows the time, and it speaks up when the time comes"(visitor) {
    const page = await visitor();
    await page.clock.install();
    await page.goto(`${HOME}/pet`);
    await page.clock.runFor(1500);
    await petOn(page).waitFor();
    await inspect(page, "The pet's page");
    await press(page, "Try a 1-minute reminder");
    const seen = [];
    for (const ms of [3000, 20_000, 20_000, 12_000, 6000]) { await page.clock.runFor(ms); seen.push(await moodOf(page)); }
    assert.deepEqual(seen, ["happy", "alert", "nervous", "panic", "late"]);
    await page.getByRole("status").filter({ hasText: "Test reminder" }).waitFor();
    await shot(page, "pet-late");
    await press(page, "10 min aur");
    assert.equal((await keptBy(page)).reminders.length, 1);
    await page.clock.runFor(1000);
    await petOn(page).press("d");
    assert.equal(await moodOf(page), "party");
    assert.equal((await keptBy(page)).onTime, 1);
    await press(page, /Wapas karo/);
    assert.deepEqual([(await keptBy(page)).reminders.length, (await keptBy(page)).onTime], [1, 0]);
    await page.evaluate(() => { // two at the same moment: both get their turn
      const from = Date.now(), at = (id, text) => ({ id, text, from, due: from + 5000 });
      localStorage.setItem("kal-pakka-pet", JSON.stringify({ met: true, reminders: [at("a", "Chai"), at("b", "Dawai")] }));
      dispatchEvent(new Event("kal-pakka-pet-change"));
    });
    await page.clock.runFor(6500);
    await page.getByRole("status").filter({ hasText: "Chai" }).waitFor();
    await press(page, "Ho gaya!");
    await page.clock.runFor(1500);
    await page.getByRole("status").filter({ hasText: "Dawai" }).waitFor();
  },
  async "Pakku makes a bed when it's left alone, and gets up for you and for a reminder"(visitor) {
    const page = await visitor({ viewport: { width: 1360, height: 860 } });
    await page.clock.install({ time: new Date("2026-12-26T12:00:00+05:30") });
    await page.goto(`${HOME}/pet`);
    await page.clock.runFor(1500);
    const bedOf = () => petOn(page).locator("[data-mood]").getAttribute("data-bed");
    await petOn(page).press("p");
    await page.clock.runFor(170_000);
    assert.equal(await bedOf(), null);
    await page.clock.runFor(16_500); // the 3 minutes start when it has stopped talking
    assert.deepEqual([await bedOf(), await moodOf(page)], ["making", "sleepy"]);
    await shot(page, "pet-making-bed");
    await page.clock.runFor(4000);
    assert.deepEqual([await bedOf(), await moodOf(page)], ["in", "asleep"]); // hanging from its nail
    await shot(page, "pet-jhoola");
    await petOn(page).press("p");
    assert.deepEqual([await bedOf(), await moodOf(page)], [null, "alert"]);
    await page.evaluate(() => { // on the floor, with something due in 20 minutes
      const from = Date.now(), pet = JSON.parse(localStorage.getItem("kal-pakka-pet"));
      localStorage.setItem("kal-pakka-pet", JSON.stringify({ ...pet, spots: { page: { x: 0.8, up: 0 } }, reminders: [{ id: "a", text: "Chai", from, due: from + 20 * 60_000 }] }));
      dispatchEvent(new Event("kal-pakka-pet-change"));
    });
    await page.clock.runFor(200_000);
    assert.equal(await bedOf(), "in");
    await inspect(page, "The pet in bed");
    await shot(page, "pet-bed");
    await page.clock.runFor(10 * 60_000);
    assert.deepEqual([await bedOf(), await moodOf(page)], [null, "nervous"]); // it's up before the time comes
    await page.getByRole("status").filter({ hasText: "Chai" }).waitFor();
    await petOn(page).press("z"); // sent to bed, although something is close
    assert.deepEqual([await bedOf(), await moodOf(page)], ["making", "sleepy"]);
    await page.clock.runFor(4000);
    assert.deepEqual([await bedOf(), await moodOf(page)], ["in", "asleep"]);
    await petOn(page).press("z");
    assert.equal(await bedOf(), null);
    await page.clock.runFor(2000);
    await petOn(page).press("z");
    await page.clock.runFor(8 * 60_000);
    assert.equal(await bedOf(), null); // the time has come, so it's up and says so
    await page.getByRole("status").filter({ hasText: "Chai" }).waitFor();
  },
  async "Pakku's keys never clash with typing, and a promise asks before it closes"(visitor) {
    const page = await visitor();
    await page.goto(`${HOME}/pet`);
    await petOn(page).press("n");
    await page.keyboard.type("dishes h s p 5 min");
    await inspect(page, "The pet's box");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("kal-pakka-pet") ?? "{}").reminders?.[0]?.text === "dishes h s p");
    await petOn(page).press("d");
    await petOn(page).press("n");
    await press(page, "Add someone’s promise");
    await page.getByPlaceholder(/budhvaar tak pakka/).fill("Tailor: blouse parso tak pakka");
    await press(page, "Read it");
    await page.getByLabel("The work").fill("Blouse");
    await page.getByLabel("Who promised it").fill("Tailor");
    await press(page, "Yes, save it");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await page.getByRole("button", { name: /^Pakku\. Blouse: .* left/ }).press("d");
    await page.getByRole("status").filter({ hasText: "Blouse" }).waitFor(); // it asks, and nothing has changed yet
    assert.equal(await page.evaluate(() => fetch("/api/state").then((r) => r.json()).then((s) => s.tasks[0].status)), "open");
    await press(page, "Ho gaya!");
    await page.waitForFunction(() => fetch("/api/state").then((r) => r.json()).then((s) => s.tasks[0].status === "done"));
  },
  async "Pakku can be carried, dressed and hidden, and stays off a phone's board"(visitor) {
    const page = await visitor({ viewport: { width: 1360, height: 860 } });
    await page.goto(`${HOME}/board`);
    await page.getByRole("button", { name: /^Pakku\. Kitchen cabinets: 2 din left/ }).waitFor();
    const box = await petOn(page).boundingBox();
    await page.mouse.move(box.x + 60, box.y + 60);
    await page.mouse.down();
    await page.mouse.move(700, 300, { steps: 10 });
    await page.waitForTimeout(500);
    assert.equal(await moodOf(page), "hanging");
    await page.mouse.up();
    const { board } = (await keptBy(page)).spots;
    assert.ok(board.up > 300 && board.x > 0.4 && board.x < 0.6, `it was left at ${JSON.stringify(board)}`);
    await petOn(page).click();
    await press(page, "Dress up");
    await page.locator("label", { hasText: "Moochh" }).click();
    await page.getByLabel("Name").fill("Chintu");
    await inspect(page, "The pet's wardrobe");
    await shot(page, "pet-dress");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /^Chintu\./ }).press("h");
    assert.deepEqual([(await keptBy(page)).wear, (await keptBy(page)).hidden], ["moochh", true]);
    const phone = await visitor({ viewport: { width: 390, height: 844 } });
    await phone.goto(`${HOME}/board`);
    await phone.getByRole("button", { name: /^Jump to/ }).waitFor();
    assert.equal(await petOn(phone).count(), 0);
    await phone.goto(`${HOME}/pet`);
    await petOn(phone).click();
    await inspect(phone, "The pet on a phone");
  },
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
    const project = page.getByRole("region", { name: "Project recovery" });
    await project.getByText("Can I still meet my deadline?").click();
    await project.getByLabel("Target date").fill("2027-01-01");
    const durations = project.getByRole("spinbutton");
    for (const [i, days] of ["0", "1", "2"].entries()) await durations.nth(i).fill(days);
    await project.getByText("31 Dec 2026 → 2 Jan 2027").waitFor();
    await project.getByText(/Resolving it today saves 0 days/).waitFor();
    const tasks = () => page.evaluate(() => fetch("/api/state").then(r => r.json()).then(s => s.tasks));
    const before = await tasks();
    await durations.first().fill("3");
    const simulation = project.getByRole("region", { name: "Blocker simulation" });
    await simulation.getByText("3 days saved").waitFor();
    await simulation.getByText("1 day late").waitFor();
    await simulation.getByText("Compare step finish dates").click();
    await simulation.getByText("5 Jan 2027 → 2 Jan 2027").waitFor();
    await simulation.evaluate(el => el.scrollIntoView({ block: "center" }));
    await shot(page, "resolve-today");
    await simulation.getByRole("slider").press("ArrowRight");
    await simulation.getByText("2 days saved").waitFor();
    await simulation.getByText("5 Jan 2027 → 3 Jan 2027").waitFor();
    assert.equal(await durations.first().inputValue(), "3");
    assert.deepEqual(await tasks(), before);
    await durations.first().fill("0");
    await project.getByRole("button", { name: /Extend Wiring/i }).click();
    await project.getByText("1 Jan 2027 → 3 Jan 2027").waitFor();
    await project.getByText("Project timeline").evaluate(el => el.scrollIntoView({ block: "center" }));
    await shot(page, "timeline");
    await project.getByText("Can I still meet my deadline?").click();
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

  ...Object.fromEntries([["a computer", { width: 1360, height: 900 }], ["a phone", { width: 360, height: 780 }]].map(([where, viewport]) => [
    `putting off your own answer gets you help, on ${where}`, async (visitor) => {
      const page = await visitor({ viewport });
      await dayOfTheCabinets(page);
      await talk(page, "Call the carpenter", ["Wiring hi nahi hui, main kaise lagaun?", "Electrician ke paas."]);
      await press(page, "Yes, ask the electrician");
      await talk(page, "Call the electrician", ["Switch kahan lagane hain, kisi ne bataya hi nahi.", "Customer ke paas hi."]);
      await press(page, "Yes, that’s me");
      const you = page.getByLabel("Asli kal: aap"), box = page.getByPlaceholder("Fridge ke paas, do switch");
      await box.fill("Mera apna jawab");
      await you.getByRole("button", { name: "Abhi nahi" }).click();
      const help = page.getByRole("region", { name: "Kya rok raha hai?" });
      await inspect(page, `What is in the way, on ${where}`);

      await help.getByRole("button", { name: "Sawaal samajh nahi aaya" }).click();
      await help.getByText("Customer ke paas hi.").waitFor({ timeout: 20_000 }); // the first look compiles this route

      await help.getByRole("button", { name: "Decide nahi ho raha" }).click();
      await help.getByText("Sample suggestions").waitFor();
      await help.getByRole("button", { name: "Counter ke upar" }).click();
      assert.equal(await box.inputValue(), "Counter ke upar");
      await sees(page, "Sample draft, not your words");
      await shot(page, `stuck-decide-${viewport.width}`);
      await press(page, "Put my own words back");
      assert.equal(await box.inputValue(), "Mera apna jawab");

      await page.clock.install();
      await help.getByRole("button", { name: "Kuch dekhna padega" }).click();
      await help.getByRole("button", { name: "Bas do minute" }).click();
      await page.reload(); // the two minutes go on
      await help.getByRole("timer").waitFor();
      await page.clock.runFor(121_000);
      await help.getByText("Do minute ho gaye").waitFor();
      await help.getByRole("button", { name: "Baad mein" }).click();

      await help.getByRole("button", { name: "khaane ke baad" }).click();
      const time = help.getByLabel("At what time?");
      await time.fill("baad mein kabhi");
      await time.press("Enter"); // no time, so it asks. It must not send the answer either
      await help.getByRole("alert").filter({ hasText: "Type a time" }).waitFor();
      await time.fill("1 ghanta");
      await inspect(page, `Picking your own time, on ${where}`);
      await help.getByRole("button", { name: "Remind me then" }).click();
      await help.getByText("Pakku will remind you").waitFor();
      await shot(page, `stuck-time-${viewport.width}`);
      const [kept] = (await keptBy(page)).reminders;
      assert.match(kept.text, /^khaane ke baad, jawab: /);

      await help.getByRole("button", { name: "Bas mann nahi hai" }).click();
      await help.getByText("Sample suggestions").waitFor();
      await shot(page, `stuck-mood-${viewport.width}`);
      if (viewport.width > 900) {
        await page.clock.runFor(61 * 60_000);
        await page.getByRole("button", { name: "Jawab do" }).waitFor();
        await shot(page, "stuck-rings");
      }
      await box.fill("Fridge ke paas");
      await press(page, "Send my answer");
      await you.waitFor({ state: "detached" });
      await page.waitForFunction(() => JSON.parse(localStorage.getItem("kal-pakka-pet") ?? "{}").reminders?.length === 0); // answered, so it won't ring
    },
  ])),

  async "old answers around New Year, one small question at a time, and what helped"(visitor) {
    const page = await visitor({ viewport: { width: 1360, height: 900 } });
    await dayOfTheCabinets(page);
    // Two questions only you can answer. The first one holds up two tasks.
    const post = (path, body) => page.evaluate(async ([p, b]) => {
      const res = await fetch(p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    }, [path, body]);
    const by = (s, title) => s.tasks.find((t) => t.title === title);
    let board = await page.evaluate(() => fetch("/api/state").then((r) => r.json()));
    const cabinets = by(board, "Kitchen cabinets");
    board = await post("/api/tasks/link", { forTaskId: cabinets.id, title: "Wiring", owner: "contact", contactName: "Electrician", question: null });
    board = await post("/api/tasks/link", { forTaskId: by(board, "Wiring").id, title: "Switch", owner: "you", contactName: null, question: "Switch kahan, kitne, aur kaunsa colour?" });
    board = await post("/api/tasks", { title: "Table", contactName: "Welder", words: "", saidOn: board.today, day: { word: null, inDays: null, dayOfMonth: null, tense: "unclear" }, due: null });
    board = await post("/api/tasks/link", { forTaskId: by(board, "Table").id, title: "Size", owner: "you", contactName: null, question: "Table kitni badi?" });
    const mine = by(board, "Switch");
    await post("/api/scenarios", { action: "save", name: "Kitchen", goal: cabinets.id, target: "2027-01-10",
      days: { [mine.id]: "1", [by(board, "Wiring").id]: "2", [cabinets.id]: "3" } });
    await page.reload();

    const card = page.getByRole("region", { name: "Purana saal, purane kal" });
    await card.waitFor();
    assert.deepEqual(await card.getByRole("link").allTextContents(), ["Switch kahan, kitne, aur kaunsa colour?", "Table kitni badi?"]);
    await inspect(page, "Old answers around New Year");
    await shot(page, "new-year");
    await card.getByRole("button", { name: "Not now" }).click();
    await page.reload();
    const you = page.locator(`#task-${mine.id}`);
    await you.getByRole("button", { name: "Abhi nahi" }).click();
    assert.equal(await card.count(), 0); // closed stays closed

    // Wednesday 30 December, and six days of work you guessed yourself.
    await you.getByText("Kitchen cabinets: Tuesday 5 January").waitFor({ timeout: 20_000 });
    await you.getByText("Thursday 7 January").waitFor();
    await you.getByRole("button", { name: "Kuch dekhna padega" }).click();
    await shot(page, "price");

    await you.getByRole("button", { name: "Ek ek karke jawab do" }).click();
    await you.getByLabel("Switch kahan?", { exact: true }).fill("Fridge ke paas");
    await inspect(page, "One question at a time");
    await shot(page, "one-by-one");
    await you.getByLabel("Switch kahan?", { exact: true }).press("Enter"); // the next one. It must not send anything
    await you.getByRole("button", { name: "Skip this one" }).click();
    await you.getByLabel("kaunsa colour?", { exact: true }).fill("Safed");
    await you.getByRole("button", { name: "Put it in my answer" }).click();
    assert.equal(await you.getByPlaceholder("Fridge ke paas, do switch").inputValue(), "Switch kahan: Fridge ke paas. kaunsa colour: Safed.");
    await you.getByRole("button", { name: "Send my answer" }).click();

    const helped = page.getByRole("region", { name: "Kis se kaam bana?" });
    await helped.waitFor();
    assert.deepEqual(await helped.getByRole("button").allTextContents(), ["Do minute diye", "Bas kar diya"]);
    await page.getByText("3 mein se 1 ho gaya").waitFor();
    await inspect(page, "What helped");
    await shot(page, "helped");
    await helped.getByRole("button", { name: "Do minute diye" }).click();
    await helped.waitFor({ state: "detached" });
    await page.goto(`${HOME}/help`);
    await page.getByText("Do minute diye · 1").waitFor();
    await press(page, "Forget what helped me");
    await sees(page, "Forgotten.");
  },

  async "your usual delay, how long people wait for you, and Pakku asks what's in the way"(visitor) {
    const page = await visitor({ viewport: { width: 1360, height: 900 } });
    await dayOfTheCabinets(page);
    const link = (body) => page.evaluate(async (b) => {
      const { tasks: [first] } = await fetch("/api/state").then((r) => r.json());
      const res = await fetch("/api/tasks/link", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ forTaskId: first.id, owner: "you", contactName: null, ...b }) });
      return (await res.json()).tasks.find((t) => t.title === b.title).id;
    }, body);
    const answer = (id, text) => page.evaluate(([i, t]) => fetch(`/api/tasks/${i}/answer`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: t }) }).then((r) => r.ok), [id, text]);
    assert.ok(await answer(await link({ title: "Handle", question: "Handle kaunsa?" }), "Steel"));
    assert.ok(await answer(await link({ title: "Rang", question: "Kaunsa rang?" }), "Safed"));
    const mine = await link({ title: "Switch", question: "Switch kahan lagane hain?" });
    await page.evaluate((taskId) => {
      const now = Date.now(), pet = JSON.parse(localStorage.getItem("kal-pakka-pet") ?? "{}");
      localStorage.setItem("kal-pakka-pet", JSON.stringify({ ...pet, met: true, sound: false, reminders: [{ id: "a", text: "jawab: Switch", from: now - 60_000, due: now - 1000, snoozes: 2, taskId }] }));
    }, mine);
    // Three finished jobs that each moved two days. Real ones need days of calls, so these are only put in what the page reads.
    await page.route("**/api/state", async (route) => {
      const res = await route.fetch(), s = await res.json();
      for (const n of [1, 2, 3]) {
        s.tasks.push({ ...s.tasks[0], id: `old-${n}`, title: `Old job ${n}`, status: "done", blockedBy: null, due: "2026-12-22" });
        s.plan[`old-${n}`] = "nothing";
        s.root[`old-${n}`] = null;
        s.promises.push(...["2026-12-20", "2026-12-22"].map((due, i) => ({ id: `p-${n}-${i}`, taskId: `old-${n}`, words: "", saidOn: "2026-12-18", due, kept: null })));
      }
      await route.fulfill({ response: res, json: s });
    });
    await page.goto(`${HOME}/pet`); // from another page, so the question has to be remembered
    await page.getByRole("button", { name: "Kya rok raha hai?" }).click();
    await page.getByRole("region", { name: "Kya rok raha hai?" }).waitFor({ timeout: 20_000 });

    const panel = page.getByRole("region", { name: "Project recovery" });
    await panel.getByText("Can I still meet my deadline?").click();
    await panel.getByLabel("Target date").fill("2027-01-10");
    const days = panel.getByPlaceholder("Days");
    for (const box of await days.all()) await box.fill("1");
    await panel.getByText("Your last 3 finished tasks usually moved 2 days.").waitFor();
    await panel.getByRole("button", { name: "Add 2 days to this estimate" }).click();
    await panel.getByText("No promise changed.").waitFor();
    assert.equal(await days.last().inputValue(), "3");
    await panel.getByText("My Kal report").click();
    await panel.getByText("You usually answer the same day.").waitFor({ timeout: 20_000 });
    await inspect(page, "Your usual delay");
    await panel.getByText("Your last 3 finished tasks").scrollIntoViewIfNeeded();
    await shot(page, "slip");
  },

  async "a reminder can be put off twice, and then Pakku lets you choose"(visitor) {
    const page = await visitor({ viewport: { width: 1360, height: 900 } });
    await page.goto(`${HOME}/pet`);
    await page.evaluate(() => {
      const now = Date.now(), pet = JSON.parse(localStorage.getItem("kal-pakka-pet") ?? "{}");
      localStorage.setItem("kal-pakka-pet", JSON.stringify({ ...pet, met: true, sound: false, reminders: [{ id: "a", text: "Dawai lena", from: now - 60_000, due: now - 1000, snoozes: 1 }] }));
    });
    await page.reload();
    await press(page, "10 min aur");
    await page.evaluate(() => {
      const pet = JSON.parse(localStorage.getItem("kal-pakka-pet"));
      const [ring] = pet.reminders; // ten minutes later
      localStorage.setItem("kal-pakka-pet", JSON.stringify({ ...pet, said: {}, reminders: [{ ...ring, from: ring.from - 660_000, due: ring.due - 660_000 }] }));
    });
    await page.reload();
    await page.getByRole("button", { name: "Rehne do" }).waitFor();
    assert.equal(await page.getByRole("button", { name: "10 min aur" }).count(), 0);
    await inspect(page, "No third snooze");
    await shot(page, "no-third-snooze");
    await press(page, "Rehne do");
    assert.deepEqual((await keptBy(page)).reminders, []);
    await press(page, "Galti se? Wapas karo");
    assert.equal((await keptBy(page)).reminders[0].snoozes, 2);
  },

  async "sample chat separates yesterday’s kal from an estimate"(visitor) {
    const page = await visitor({ viewport: { width: 390, height: 844 } });
    await page.goto(`${HOME}/inbox`);
    await page.getByText("Pasted chat").click();
    const draft = page.getByLabel("The chat");
    const state = () => page.evaluate(() => fetch("/api/state").then(r => r.json()));
    const before = await state();
    await draft.fill("Private unfinished draft");
    await page.getByText("Try a sample WhatsApp chat").click();
    const request = page.waitForRequest(r => r.url().endsWith("/api/intake/many"));
    await press(page, "Check sample chat");
    const body = (await request).postDataJSON();
    assert.ok(!body.text.includes("Private"));
    await sees(page, "Check these 2");
    await page.locator("#found:focus").waitFor();
    assert.equal(await draft.inputValue(), "Private unfinished draft");
    const due = words => page.locator("form").filter({ hasText: words }).locator('input[type=date]').last().inputValue();
    const tomorrow = new Date(body.saidOn);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    assert.equal(tomorrow.toISOString().slice(0, 10), before.today);
    assert.equal(await due("Wiring kal"), before.today);
    assert.equal(await due("Cabinet shayad"), "");
    await shot(page, "sample-chat");
    await inspect(page, "Sample chat review");
    assert.deepEqual((await state()).tasks, before.tasks);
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

  async "spoken review follows edits without saving the promise"(visitor) {
    const page = await visitor({ viewport: { width: 390, height: 844 } });
    await page.goto(`${HOME}/board`);
    await press(page, "Add a promise");
    await page.getByPlaceholder(/budhvaar tak pakka/).fill("Tailor: blouse parso tak pakka");
    await press(page, "Read it");
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("The work").fill("Blouse");
    await dialog.getByLabel("Who promised it").fill("Tailor");
    const tasks = () => page.evaluate(() => fetch("/api/state").then(r => r.json()).then(s => s.tasks));
    const before = await tasks();
    await dialog.getByText(/Listen before saving/).click();
    await dialog.getByLabel("Read aloud in").selectOption("bn-IN");
    await press(page, "Read this promise");
    await sees(page, "Sample audio");
    await dialog.getByText(/তারিখ: /).waitFor();
    await dialog.locator('input[type=date]').fill("");
    assert.equal(await dialog.locator("audio").count(), 0);
    await press(page, "Read this promise");
    await sees(page, "তারিখ এখনও ঠিক হয়নি");
    await shot(page, "spoken-review");
    await dialog.getByLabel("The work").fill("Shirt");
    assert.equal(await dialog.locator("audio").count(), 0);
    assert.deepEqual(await tasks(), before);
    await page.route("**/api/media/review", r => r.fulfill({ status: 429, json: { error: "Voice limit reached" } }));
    await press(page, "Read this promise");
    await sees(page, "Voice limit reached");
    await press(page, "Yes, save it");
    await dialog.waitFor({ state: "hidden" });
    assert.ok((await tasks()).some(t => t.title === "Shirt" && t.due === null));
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
    const thanks = page.getByRole("region", { name: "Shukriya" }); // on its own day, so in time
    await thanks.getByText(/Shukriya Carpenter ji/).waitFor();
    await inspect(page, "Saying thank you");
    await shot(page, "shukriya");
    await press(page, "Not now");
    await thanks.waitFor({ state: "detached" });
  },

  async "a slow server and a used-up feature both say so"(visitor) {
    const page = await visitor();
    await page.goto(`${HOME}/board`);
    await press(page, /^Jump to/);
    await page.route("**/api/tasks/*/done", async (r) => { await new Promise((go) => setTimeout(go, 5500)); await r.continue(); });
    await press(page, NOT_DONE);
    await sees(page, "Still working. This is taking longer than usual.");
    await shot(page, "slow");
    await inspect(page, "The board, still working");
    await page.getByRole("button", { name: "Call the carpenter" }).waitFor();
    assert.equal(await page.getByText("Still working.").count(), 0);

    await page.route("**/api/workspace", async (r) => {
      const got = await r.fetch(), body = await got.json();
      Object.assign(body.features.document, { state: "off", why: "Kal Pakka has spent its budget for today. It comes back tomorrow." });
      await r.fulfill({ response: got, json: body });
    });
    await page.goto(`${HOME}/inbox`);
    await sees(page, "Kal Pakka has spent its budget for today.");
    await page.getByLabel("The chat").waitFor(); // pasting still works
    await page.waitForTimeout(400); // the chosen one fades in
    await shot(page, "used-up");
    await inspect(page, "The inbox, with nothing left for today");
  },

  async "the game opens a call"(visitor) {
    const page = await visitor();
    await page.goto(`${HOME}/game`);
    await inspect(page, "The game");
    await shot(page, "game");
    await page.getByRole("main").getByRole("button").first().click();
    await press(page, "Start call"); // sample mode has no voice, so it says so and you type
    await sees(page, "Voice calls are off right now, so please type.");
    await page.getByRole("button", { name: /^Record reply/ }).waitFor();
    assert.ok(await page.getByLabel("Your reply").evaluate((e) => e === document.activeElement), "You can't type straight away");
  },

  async "if the Dangal can't reach the server, the same button tries again"(visitor) {
    const page = await visitor({ viewport: { width: 390, height: 800 } });
    let down = true;
    await page.route("**/api/dangal", (r) => (down ? r.abort() : r.continue()));
    await page.goto(`${HOME}/dangal`);
    const go = page.getByRole("button", { name: "Dangal shuru karo" }), sorry = page.getByRole("alert").getByText("We can’t reach Kal Pakka.");
    await sorry.waitFor();
    assert.ok((await sorry.boundingBox()).y < 800, "You have to scroll to see what went wrong");
    await inspect(page, "The Dangal, when the server can't be reached");
    await shot(page, "dangal-failed");
    await go.click(); // still down
    await page.waitForFunction(() => !document.querySelector("main button[aria-busy=true]"));
    await sorry.waitFor();
    down = false;
    await go.click();
    await sees(page, /of 6 fights over/);
    assert.equal(await sorry.count(), 0, "The old problem is still shown");
  },

  async "six villains fight at once, a full ring plays a saved fight, and your own villain joins in"(visitor) {
    const page = await visitor({ viewport: { width: 1360, height: 900 } });
    let answer;
    const answered = new Promise((done) => { answer = done; });
    await page.route("**/api/dangal", async (r) => {
      if (r.request().method() === "GET") await answered;
      const sent = r.request().postData() ?? "";
      if (sent.includes("shayad")) return r.fulfill({ status: 429, json: { error: "The ring is full right now. Try again in a minute." } });
      if (sent.includes("blame")) return r.fulfill({ status: 502, json: { error: "Sarvam couldn't do that. Try this one again." } });
      return r.continue();
    });
    await page.goto(`${HOME}/dangal`);
    // The button is there before the server answers, and nothing moves when it does.
    const go = page.getByRole("button", { name: "Dangal shuru karo" }), spot = async () => [await go.boundingBox(), await page.getByRole("list", { name: "The fights" }).boundingBox()];
    await go.waitFor({ timeout: 5000 });
    assert.ok(await go.isDisabled(), "The Dangal can be started before it's ready");
    await page.evaluate(() => document.fonts.ready);
    const before = await spot();
    await shot(page, "dangal-loading");
    answer();
    await page.waitForFunction(() => !document.querySelector("main button[aria-busy=true]"));
    assert.deepEqual(await spot(), before, "The page moved when the Dangal was ready");
    await go.click();
    await sees(page, "The ring is full right now.");
    const card = (name) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name }) });
    await card("Shayad Singh").getByText("Recorded").waitFor();
    await card("Blame Master").getByText("This one broke.").waitFor(); // shown, not hidden
    await press(page, "Show everything now");
    await sees(page, /1 didn’t finish/);
    await card("Gussa Uncle").getByText("Ab call nahi").waitFor();
    await inspect(page, "The Dangal, when it's over");
    await shot(page, "dangal");
    await press(page, "Write your own villain");
    await page.keyboard.type("My uncle who says yes to everything");
    await page.keyboard.press("Enter");
    await card("Your villain").getByText("My uncle who says yes to everything").waitFor();
    await card("Your villain").getByText("Koi date nahi").waitFor({ timeout: 30000 });
    await page.getByRole("status").getByText(/^\d of \d/).waitFor();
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

  async "the puppet show can be walked step by step, with and without motion"(visitor) {
    await Promise.all(["reduce", "no-preference"].map(async (reducedMotion) => {
      const page = await visitor({ reducedMotion });
      await page.goto(HOME, { waitUntil: "networkidle" });
      await page.getByRole("heading", { level: 1, name: "“Kal ho jayega” isn’t a date." }).waitFor();
      if (reducedMotion === "reduce") return void await page.getByRole("heading", { name: "Who is holding up the kitchen?" }).waitFor(); // only the words
      const show = page.getByRole("group", { name: "Move through the story" }), now = (name) => show.locator('[aria-current="step"]').and(page.getByRole("button", { name, exact: true })).waitFor();
      await show.getByRole("button", { name: "Next" }).click();
      await now("Carpenter");
      await show.getByRole("button", { name: "Next" }).click();
      await now("Electrician");
      await show.getByRole("button", { name: "Back" }).click();
      await now("Carpenter");
      await show.getByRole("button", { name: "Skip" }).click();
      await page.waitForFunction(() => Math.abs(document.getElementById("rest").getBoundingClientRect().top) < 200);
    }));
  },

  ...Object.fromEntries((process.env.EVERY_LANGUAGE ? readdirSync("src/components/translations").map((f) => f.slice(0, -5)) : ["ta-IN", "ur-IN"]).map((lang) => [lang, /^(ur|ks|sd)/.test(lang) ? "rtl" : "ltr"]).map(([lang, dir]) => [`everything on the screen is in the chosen language, ${lang}`, async (visitor) => {
    const page = await visitor();
    await dayOfTheCabinets(page);
    await page.evaluate((l) => localStorage.setItem("kal-pakka-ui", l), lang);
    for (const path of ["/", "/board", "/inbox", "/memory", "/pet", "/game", "/help", "/pipeline", "/privacy", "/room"]) {
      await page.goto(HOME + path, { waitUntil: "networkidle" });
      await page.waitForFunction((d) => document.documentElement.dir === d || document.querySelector(`[dir="${d}"]`), dir);
      await page.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; }));
      await page.waitForTimeout(600);
      for (const text of await page.evaluate(IN_LATIN, NAMES.source)) problems.push(`${path} in ${lang} still says: ${text}`);
      for (const width of [360, 1024, 1280]) {
        await page.setViewportSize({ width, height: 780 });
        await page.waitForTimeout(150);
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (wide > 0) problems.push(`${path} in ${lang}: ${wide}px wider than ${width}px`);
      }
      await page.setViewportSize({ width: 1000, height: 900 });
    }
  }])),

  async "the home page can be read without scripts"(visitor) {
    const page = await visitor({ javaScriptEnabled: false });
    await page.goto(HOME);
    await page.getByRole("heading", { level: 1 }).waitFor();
    await page.getByRole("heading", { name: "Who is holding up the kitchen?" }).waitFor();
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

  async "Panchayat is easy to find, and hides while it's switched off"(visitor) {
    const page = await visitor();
    const door = (within) => within.getByRole("link", { name: /Sabko bulao|Panchayat/ });
    await page.goto(HOME, { waitUntil: "networkidle" });
    assert.equal(await door(page.getByRole("region", { name: "Panchayat" })).getAttribute("href"), "/room");
    assert.equal(await door(page.getByRole("contentinfo")).getAttribute("href"), "/room");
    for (const width of [1280, 360]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`${HOME}/board`, { waitUntil: "networkidle" });
      assert.equal(await door(page.getByRole("main")).getAttribute("href"), "/room"); // one button, wherever it sits at this width
    }
    await page.evaluate(() => { delete document.documentElement.dataset.rooms; });
    assert.equal(await door(page).count(), 0);
    await page.keyboard.press("Control+k");
    await page.getByRole("dialog", { name: "Go anywhere" }).waitFor();
    await page.keyboard.type("panchayat");
    await sees(page, "Nothing here has that name.");
    await page.keyboard.press("Escape");
    await page.reload({ waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    await page.keyboard.type("panchayat");
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/room$/);
    await inspect(page, "The Panchayat lobby");
    await page.evaluate(() => localStorage.setItem("kal-pakka-ui", "hi-IN"));
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector("main select").value === "hi-IN"); // the room follows the language you read in
  },

  async "Bahana Dangal is easy to find from the home page, the menu and the game"(visitor) {
    const page = await visitor();
    const door = (within) => within.getByRole("link", { name: /Bahana Dangal|Dangal shuru karo/ });
    for (const [width, height] of [[1440, 860], [768, 1024], [390, 844], [360, 640]]) {
      await page.setViewportSize({ width, height });
      await page.goto(HOME, { waitUntil: "networkidle" });
      const sign = page.locator(".t-dangal"), at = await sign.boundingBox();
      assert.equal(await sign.getAttribute("href"), "/dangal");
      assert.ok(at && at.x >= 0 && at.y >= 64 && at.x + at.width <= width && at.y + at.height <= height, `the sign is off the screen at ${width}px`);
      assert.ok(at.height >= 44, `the sign is too small to press at ${width}px`);
      const top = await sign.evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); });
      assert.ok(top, `something covers the sign at ${width}px`);
    }
    assert.equal(await door(page.locator("#rest > section").first()).getAttribute("href"), "/dangal");
    assert.equal(await door(page.getByRole("contentinfo")).getAttribute("href"), "/dangal");
    await page.goto(`${HOME}/game`, { waitUntil: "networkidle" });
    assert.equal(await door(page.getByRole("main")).getAttribute("href"), "/dangal");
    await page.keyboard.press("Control+k");
    await page.getByRole("dialog", { name: "Go anywhere" }).waitFor();
    await page.keyboard.type("dangal");
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/dangal$/);
  },

  async "Khud Ko Call is easy to find from the home page, the menu and the red page"(visitor) {
    const page = await visitor();
    const door = (within) => within.getByRole("link", { name: "Khud ko call karo" });
    await page.goto(HOME, { waitUntil: "networkidle" });
    assert.equal(await door(page.getByRole("main")).getAttribute("href"), "/mirror");
    assert.equal(await door(page.getByRole("contentinfo")).getAttribute("href"), "/mirror");
    await dayOfTheCabinets(page);
    await talk(page, "Call the carpenter", ["Wiring hi nahi hui, main kaise lagaun?", "Electrician ke paas."]);
    await press(page, "Yes, ask the electrician");
    await talk(page, "Call the electrician", ["Switch kahan lagane hain, kisi ne bataya hi nahi."]);
    await press(page, "Yes, that’s me");
    const red = door(page.getByRole("main"));
    await red.waitFor();
    await inspect(page, "The red page with the way to call yourself");
    await red.scrollIntoViewIfNeeded();
    await shot(page, "khud-ko-call-door");
    await page.setViewportSize({ width: 360, height: 800 });
    await inspect(page, "The red page with the way to call yourself, on a phone");
    await red.scrollIntoViewIfNeeded();
    await shot(page, "khud-ko-call-door-phone");
    await red.click();
    await page.waitForURL(/\/mirror$/);
    await page.getByRole("heading", { level: 1, name: "Khud ko call karo" }).waitFor();
    await page.getByText("Waiting for you:").waitFor();
    const consent = page.getByRole("region", { name: /Say yes, in your own voice/ });
    await consent.getByRole("button", { name: "Start", exact: true }).waitFor();
    await consent.getByText(/Tap the button, read this aloud/).waitFor();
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

  async "the same menu is on every page, and says where you are"(visitor) {
    const places = [["Today", "/board"], ["Inbox", "/inbox"], ["Search", "/memory"], ["Pakku", "/pet"], ["Game", "/game"], ["Settings", "/help"]];
    await Promise.all([1360, 390].map(async (width) => {
      const page = await visitor({ viewport: { width, height: 800 } });
      await page.goto(HOME);
      const menu = page.getByRole("navigation", { name: "Main" });
      for (const [name, path] of places) {
        await menu.getByRole("link", { name, exact: true }).press("Enter"); // the dev badge covers the first tab, so no click
        await page.waitForURL(`${HOME}${path}`);
        await menu.locator('[aria-current="page"]', { hasText: name }).waitFor();
      }
    }));
  },

  async "every page opens at its top, even from the bottom of a long one"(visitor) {
    await Promise.all([1360, 390].map(async (width) => {
      const page = await visitor({ viewport: { width, height: 700 }, reducedMotion: "no-preference" }); // the stage is one of the parts
      await page.goto(`${HOME}/pet`);
      for (const path of ["/", "/help", "/", "/game", "/", "/privacy", "/", "/board", "/", "/inbox", "/", "/memory", "/pet"]) {
        await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
        await page.locator(`a[href="${path}"]:visible`).first().press("Enter");
        await page.waitForURL(`${HOME}${path}`);
        await page.waitForTimeout(500);
        assert.equal(await page.evaluate(() => Math.round(scrollY)), 0, `${path} didn't open at its top at ${width}px`);
      }
    }));
  },

  async "how it looks is remembered, with no flash of the other theme"(visitor) {
    const page = await visitor();
    await page.goto(`${HOME}/help`, { waitUntil: "networkidle" });
    await page.getByText("Sample", { exact: true }).first().waitFor(); // before the page is awake, a click is lost
    await page.getByRole("radio", { name: "Night" }).check({ force: true });
    await page.goto(HOME, { waitUntil: "commit" });
    await page.waitForFunction(() => document.body?.children.length > 1); // the first thing in the body sets the theme, before anything is drawn
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
  },

  async "nothing is wider than the screen, from 320 to 1920px"(visitor) {
    const page = await visitor();
    await dayOfTheCabinets(page);
    for (const path of ["/", "/board", "/inbox", "/memory", "/help", "/game", "/pipeline", "/dangal", "/room"]) {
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
      for (const path of ["/", "/board", "/inbox", "/memory", "/help", "/game", "/pipeline", "/dangal", "/room"]) {
        await page.goto(HOME + path, { waitUntil: "networkidle" });
        await inspect(page, `${path} at ${width}px, ${colorScheme}`);
        await shot(page, `${path.slice(1) || "home"}-${width}-${colorScheme}`);
      }
      // These tests run on sample data, but on the live site this list says "Works" in green.
      await page.route("**/api/workspace", async (r) => {
        const res = await r.fetch(), body = await res.json();
        for (const f of Object.values(body.features)) f.state = "live";
        await r.fulfill({ response: res, json: body });
      });
      await page.goto(`${HOME}/help`, { waitUntil: "networkidle" });
      await page.getByText("Works", { exact: true }).first().waitFor();
      await inspect(page, `/help with everything on at ${width}px, ${colorScheme}`);
      await shot(page, `help-on-${width}-${colorScheme}`);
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
  while (journeys.length) await Promise.all(journeys.splice(0, Number(process.env.TABS ?? 3)).map(run));
} finally {
  await browser?.close();
  try { process.kill(-server.pid); } catch { /* it had already stopped */ }
}
for (const p of new Set(problems)) console.log(`PROBLEM  ${p}`);
process.exitCode = failed || problems.length ? 1 : 0;
