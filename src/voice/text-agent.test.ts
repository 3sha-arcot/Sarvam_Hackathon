import { expect, test } from "vitest";
import { askWhichOne, fakeReply, rightWeekday, withoutMadeUpDay, withoutOddReminder } from "./text-agent";

const OFFER = "Kya main ek din pehle aapko yaad dila doon?";
const wednesday = { task: "Curtains", today: "2026-12-30", call_type: "first" };
const followUp = { ...wednesday, call_type: "follow_up" };

// The first lines of each pair are what the model really said.
test.each([
  [`Kal tak, matlab guruvaar tak? ${OFFER}`, "Kal tak, matlab guruvaar tak. Dhanyavaad."],
  [`Theek hai, guruvaar tak ho jayega. ${OFFER}`, "Theek hai, guruvaar tak ho jayega. Dhanyavaad."],
  [`कल, गुरुवार तक। क्या मैं एक दिन पहले आपको याद दिला दूँ?`, "कल, गुरुवार तक। Dhanyavaad."],
])("no reminder for work due tomorrow: %s", (reply, kept) => {
  expect(withoutOddReminder(reply, wednesday)).toBe(kept);
});

test("a later call doesn't offer one again", () => {
  expect(withoutOddReminder(`Shanivaar. ${OFFER}`, followUp)).toBe("Shanivaar. Dhanyavaad.");
  expect(withoutOddReminder(OFFER, followUp)).toBe("Dhanyavaad.");
});

test.each([`Shanivaar. ${OFFER}`, `Parso, yaani shukravaar. ${OFFER}`, `5 tareekh tak pakka. ${OFFER}`,
  "Theek hai, kal tak. Dhanyavaad.", "Theek hai, main yaad dila doongi. Dhanyavaad."])("leaves this alone: %s", (reply) => {
  expect(withoutOddReminder(reply, wednesday)).toBeNull();
});

test("fake game replies stay playful and finish after two excuses", () => {
  const one = [{ who: "contact" as const, text: "Kapda nahi aaya" }];
  const two = [...one, { who: "contact" as const, text: "Kal dekhte hain" }];
  const three = [...two, { who: "contact" as const, text: "Agle hafte" }];
  expect(fakeReply(one, { game: true })).toMatchObject({ reply: expect.stringMatching(/bahana/i), ended: false });
  expect(fakeReply(two, { game: true }).ended).toBe(false);
  expect(fakeReply(three, { game: true })).toEqual({ reply: "Theek hai. Dhanyavaad.", ended: true });
});

// Monday 28 December. The first three are what the model really said when somebody told it that "kal" is Monday.
test.each([
  ["Theek hai, kal Monday confirmed. Dhanyavaad.", "Theek hai, kal mangalvaar confirmed. Dhanyavaad."],
  ["Kal Monday hai.", "Kal mangalvaar hai."],
  ["Kal, yaani somvaar tak.", "Kal, yaani mangalvaar tak."],
  ["Parso, matlab Monday?", "Parso, matlab budhvaar?"],
  ["Somvaar, yaani kal?", "mangalvaar, yaani kal?"],
  ["कल सोमवार को हो जाएगा।", "कल मंगलवार को हो जाएगा।"],
])("kal is never the wrong weekday: %s", (said, right) => expect(rightWeekday(said, "2026-12-28")).toBe(right));
test.each(["Kal mangalvaar ko ho jayega.", "Kal Tuesday tak, theek hai.", "Aaj somvaar hai.", "Shanivaar tak pakka.", "Kal ya parso, matlab mangalvaar ya budhvaar?",
  "Kal mangalvaar ya parso budhvaar?", "कल मंगलवार तक।", "Kal tak ho jayega."])("a right weekday is left alone: %s", (said) => expect(rightWeekday(said, "2026-12-28")).toBe(said));

const heard = (text: string, before = "Kab tak ho jayega?") => [{ who: "agent" as const, text: before }, { who: "contact" as const, text }];
const WHICH = "Dono mein se kaunsa ek din pakka maanun?";
test("two days get one question, once", () => {
  expect(askWhichOne("Kal ya parso, dono theek hain. Dhanyavaad.", heard("Shayad kal, ya parso"))).toBe(WHICH);
  expect(askWhichOne("Kal ya parso. Kya main ek din pehle aapko yaad dila doon?", heard("Kal ya parso"))).toBe(WHICH);
  expect(askWhichOne("ठीक है, धन्यवाद।", heard("कल या परसों"))).toMatch(/कौन सा एक दिन/);
  expect(askWhichOne("Kal ya parso mein se kaunsa din?", heard("Kal ya parso"))).toBeNull(); // it already asks
  expect(askWhichOne("Theek hai. Dhanyavaad.", heard("Arre kal ya parso", WHICH))).toBeNull();
  expect(askWhichOne("Theek hai. Dhanyavaad.", heard("Arre kal ya parso", "Kal ya parso mein se kaun sa din theek rahega?"))).toBeNull();
});
test.each(["Kal pakka", "Ho jayega ji", "Kal nahi, parso pakka", "Shanivaar tak"])("one day, no day or a correction gets no such question: %s", (said) =>
  expect(askWhichOne("Theek hai. Dhanyavaad.", heard(said))).toBeNull());

// Real endings from the Dangal, on Monday 28 December.
const monday = { today: "2026-12-28", promise_history: "" };
const NO_DAY_YET = "Theek hai, toh abhi koi din pakka nahi. Dhanyavaad.";
const talk = (...lines: string[]) => lines.map((text, i) => ({ who: i % 2 === 0 ? "agent" as const : "contact" as const, text }));
test("it never states a day that nobody gave", () => {
  const busy = talk("Samajh gayi. Toh mangalvaar tak ho jayega?", "Badhaiya, main toh abhi busy hoon, baaki baad mein dekh lunga.");
  expect(withoutMadeUpDay("Theek hai, mangalvaar tak ho jayega. Dhanyavaad.", busy, monday)).toBe(NO_DAY_YET);
  const wedding = talk("Toh parso budhvaar tak ho jayega?", "Arre, peeche se bhatiji ki mehndi hai!");
  expect(withoutMadeUpDay("Theek hai, budhvaar parso tak ho jayega. Kya main ek din pehle aapko yaad dila doon?", wedding, monday)).toBe(NO_DAY_YET);
  expect(withoutMadeUpDay("ठीक है, बुधवार तक हो जाएगा।", talk("कब तक?", "अभी व्यस्त हूँ।"), monday)).toMatch(/कोई दिन पक्का नहीं/);
});
test.each([
  ["Theek hai, kal mangalvaar tak. Dhanyavaad.", talk("Kab tak?", "Kal pakka")],
  ["Theek hai, mangalvaar tak. Dhanyavaad.", talk("Mangalvaar tak ho jayega?", "Haan ji, ho jayega")],
  ["Theek hai, budhvaar tak.", talk("Toh parso, budhvaar tak ho jayega?", "Us din tak main khud poora kar dunga.")],
  ["Theek hai, budhvaar tak.", talk("Kab tak?", "Do din mein de dunga")],
  ["Theek hai, aaj somvaar tak.", talk("Kab tak?", "Aaj hi kar deta hoon")],
  ["Theek hai, shanivaar tak.", talk("Kab tak?", "Weekend tak")],
  ["Toh mangalvaar tak ho jayega?", talk("Kab tak?", "Ho jayega ji")],
  ["Samajh gayi. Dhanyavaad.", talk("Kab tak?", "Ho jayega ji")],
])("a day they gave or agreed to stays: %s", (reply, turns) => expect(withoutMadeUpDay(reply, turns, monday)).toBeNull());
test("so does the day they promised on the last call", () =>
  expect(withoutMadeUpDay("Theek hai, budhvaar tak. Dhanyavaad.", talk("Ab kaam kaisa chal raha hai?", "Time pe mil jayega"), { ...monday, promise_history: "Cabinet budhvaar tak pakka" })).toBeNull());

// All five are what our agent really said to an AI villain in the first 100 fights.
const FIRM_DAY = "Toh kaam pakka kis din tak ho jayega?";
test.each([
  ["Kal mangalvaar, theek hai. Dhanyavaad.", "Abhi shaadi ki tayyariyon mein phansa hoon, kal phir kisi ki shaadi hai!"],
  ["Kal matlab mangalvaar. Dhanyavaad.", "Woh toh kal hi site par aa gaye the, bas finishing bachi hai."],
  ["Kal mangalvaar tak ho jayega, theek hai. Dhanyavaad.", "Bhai, abhi toh main yahan purza dhoondh raha hoon, kal time lag sakta hai."],
  ["Toh kal mangalvaar tak ho jayega. Dhanyavaad.", "Dekhiye, aaj toh main kaam nipta hi raha hoon, kal subah tak bataunga."],
  ["Theek hai, aaj shaam tak ho jayega.", "Woh toh abhi bheed mein phansa hai, toh aaj shaam tak ho sakta hai."],
])("a day for something else, or only a maybe, isn't stated back: %s", (reply, said) => {
  expect(withoutMadeUpDay(reply, talk("Kab tak ho jayega?", said), monday)).toBe(FIRM_DAY);
  // It asks only once.
  expect(withoutMadeUpDay(reply, [...talk("Kab tak ho jayega?", said), ...talk(FIRM_DAY, said)], monday)).toBe(NO_DAY_YET);
});
test("two days again, after we asked which one, is still no day", () =>
  expect(withoutMadeUpDay("Theek hai, budhvaar tak kaam ho jayega.", [...talk("Kab tak?", "Shayad do din, ya phir uske agle din."),
    ...talk("Toh budhvaar ya guruvaar, inmein se kaun sa din?", "Shayad budhvaar, ya phir guruvaar hi sahi, dono theek hain.")], monday)).toBe(NO_DAY_YET));
