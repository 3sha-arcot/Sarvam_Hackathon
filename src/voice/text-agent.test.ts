import { expect, test, vi } from "vitest";
import { askWhichOne, fakeReply, nextReply, rightWeekday, withoutAskingAgain, withoutMadeUpDay, withoutOddReminder } from "./text-agent";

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

// All six are what our agent really said to an AI villain in our first runs.
const FIRM_DAY = "Toh kaam pakka kis din tak ho jayega?";
test.each([
  ["Kal mangalvaar, theek hai. Dhanyavaad.", "Abhi shaadi ki tayyariyon mein phansa hoon, kal phir kisi ki shaadi hai!"],
  ["Kal matlab mangalvaar. Dhanyavaad.", "Woh toh kal hi site par aa gaye the, bas finishing bachi hai."],
  ["Kal mangalvaar tak ho jayega, theek hai. Dhanyavaad.", "Bhai, abhi toh main yahan purza dhoondh raha hoon, kal time lag sakta hai."],
  ["Toh kal mangalvaar tak ho jayega. Dhanyavaad.", "Dekhiye, aaj toh main kaam nipta hi raha hoon, kal subah tak bataunga."],
  ["Kal mangalvaar tak parts aa jayenge. Dhanyavaad.", "Woh parts abhi market mein out of stock hain, kal tak nahi aayenge."],
  ["Theek hai, aaj shaam tak ho jayega.", "Woh toh abhi bheed mein phansa hai, toh aaj shaam tak ho sakta hai."],
])("a day for something else, or only a maybe, isn't stated back: %s", (reply, said) => {
  expect(withoutMadeUpDay(reply, talk("Kab tak ho jayega?", said), monday)).toBe(FIRM_DAY);
  // It asks only once.
  expect(withoutMadeUpDay(reply, [...talk("Kab tak ho jayega?", said), ...talk(FIRM_DAY, said)], monday)).toBe(NO_DAY_YET);
});
test.each([
  ["Kal budhvaar ko ho jayega. Dhanyavaad.", "Abhi toh machine bilkul jam ho gayi hai, main part kal market se launga."],
  ["Parso, budhvaar tak ho jayega. Dhanyavaad.", "Main do din mein part launga."],
  ["Kal mangalvaar ko ho jayega. Dhanyavaad.", "Dukan wala kal part layega."],
  ["Kal mangalvaar ko ho jayega. Dhanyavaad.", "Abhi toh bas pankha chal raha hai, mechanic kal aayega."],
  ["Parso budhvaar ko ho jayega. Dhanyavaad.", "Do din mein electrician aa jayega."],
])("the day they get the part, or somebody comes, isn't stated back as the day of the work: %s", (reply, said) =>
  expect(withoutMadeUpDay(reply, talk("Kab tak ho jayega?", said), monday)).toBe(FIRM_DAY));
test("two days again, after we asked which one, is still no day", () =>
  expect(withoutMadeUpDay("Theek hai, budhvaar tak kaam ho jayega.", [...talk("Kab tak?", "Shayad do din, ya phir uske agle din."),
    ...talk("Toh budhvaar ya guruvaar, inmein se kaun sa din?", "Shayad budhvaar, ya phir guruvaar hi sahi, dono theek hain.")], monday)).toBe(NO_DAY_YET));
test.each([
  ["Theek hai, kal mangalvaar tak ho jayega. Dhanyavaad.", "Aaj toh main plywood lene bazaar jaa raha hoon, kal tak toh aunga bhi nahi."],
  ["Theek hai, kal mangalvaar tak ho jayega. Dhanyavaad.", "Abhi toh part dukan pe nahi mila, kal tak toh aana hi nahi hai."],
  ["Theek hai, carpenter kal subah aayega. Dhanyavaad.", "Carpenter abhi gaon chala gaya hai, kal subah tak wapas nahi aayega."],
  ["Kal mangalvaar ko ho jayega. Dhanyavaad.", "Abhi toh machine kharab padi hai, parts kal aayenge."],
])("a day they ruled out, or when only the parts come, isn't the day of the work: %s", (reply, said) =>
  expect(withoutMadeUpDay(reply, talk("Kab tak ho jayega?", said), monday)).toBe(FIRM_DAY));
test.each([
  ["Theek hai, kal tak ho jayega.", "Haan kal mil jayega koi dikkat nahi"], ["Theek hai, kal tak ho jayega.", "Parts kal aayenge aur kal hi laga dunga"],
  ["Theek hai, kal tak ho jayega.", "Bhai aaj nahi kal kar dunga"], ["Theek hai, shanivaar tak.", "Shukravaar ko nahi aa sakta, shanivaar ko aaunga."],
  ["Theek hai, parts kal aa jayenge.", "Parts kal aayenge"], ["Theek hai, parso tak.", "Kal nahi hua toh parso pakka"],
])("a real promise next to a nahi stays: %s", (reply, said) => expect(withoutMadeUpDay(reply, talk("Kab tak ho jayega?", said), monday)).toBeNull());

// The first is what our agent really said on the live site.
test.each([
  ["Theek hai, mangalvaar ya budhvaar tak ho jayega. Dhanyavaad.", "Din toh kal bhi aa sakta hai aur parson bhi."],
  ["Theek hai. Dhanyavaad.", "Kal bhi ho sakta hai, parso bhi."],
])("kal bhi, parso bhi is no day yet: %s", (reply, said) => {
  expect(askWhichOne(reply, heard(said))).toBe(WHICH);
  expect(withoutMadeUpDay(reply, [...heard(said), ...heard(said, WHICH)], monday)).toBe(reply.includes("vaar") ? NO_DAY_YET : null);
});
test("nor is shayad somwar, however it's spelled", () => {
  const shayad = talk("Toh agle hafte kaunsa din aapko theek rahega?", "Shayad somwar, ya budhwar, usse pehle bhi ho jayega.");
  expect(askWhichOne("Somwar theek hai. Kya main ek din pehle aapko yaad dila doon?", shayad)).toBe(WHICH);
  const again = [...shayad, ...talk("Somwar theek hai. Kya main ek din pehle aapko yaad dila doon?", "Shayad somwar, ya phir agle mahine, yaad dilane ki zaroorat nahi padegi.")];
  expect(withoutMadeUpDay("Somwar ko kaam ho jayega, main Riya ji ko bata deti hoon. Dhanyavaad.", again, monday)).toBe(FIRM_DAY);
  expect(withoutMadeUpDay("Theek hai, somwar tak. Dhanyavaad.", talk("Kab tak?", "Somwar tak pakka"), monday)).toBeNull();
});
test("a day that can come, or can be, is only a maybe", () => {
  const kal = "Theek hai, kal mangalvaar tak. Dhanyavaad.";
  for (const said of ["Kal tak mil sakta hai", "Kal bhi aa sakta hai ji", "कल तक मिल सकता है"]) expect(withoutMadeUpDay(kal, heard(said), monday)).toMatch(/kis din tak|किस दिन तक/);
  for (const said of ["Kal kar sakta hoon", "Kal kar sakte hain, pakka", "Kal bhi kaam karunga aur kal bhi aap aa jaiye, kal pakka"]) expect(withoutMadeUpDay(kal, heard(said), monday)).toBeNull();
  expect(askWhichOne("Samajh gayi. Dhanyavaad.", heard("Kal bhi nahi, parso bhi nahi"))).toBeNull(); // neither of them, so there is nothing to choose
});

// A real call to "my uncle who says yes to everything", on the live site.
const uncle = talk("Kab tak ho jayega?", "Bhai, main abhi site pe hoon aur ek pipe fat gaya hai, toh kal tak toh bilkul nahi ho payega.", "Toh mangalvaar tak ho jayega?",
  "Mangalvaar ka koi chance nahi hai bhai, abhi mistri naya shutter fit kar raha hai.", "Toh parso budhvaar ko ho payega?",
  "Budhvaar toh door ki baat hai bhai, kal carpenter aane wala hai toh parso toh aur late ho jayega.");
test("a day they turned down isn't offered to them again", () => {
  expect(withoutAskingAgain("Toh mangalvaar tak ho jayega?", uncle.slice(0, 2), monday)).toBe(FIRM_DAY); // kal is Tuesday
  expect(withoutAskingAgain("Toh parso budhvaar ko ho payega?", uncle.slice(0, 4), monday)).toBeNull(); // nobody has said anything about Wednesday yet
  expect(withoutAskingAgain("Toh kal mangalvaar ko ho jayega?", uncle, monday)).toBe(FIRM_DAY);
  expect(withoutAskingAgain("Toh kal mangalvaar ko ho jayega?", [...uncle, ...talk(FIRM_DAY, "Pata nahi bhai")], monday)).toBe(NO_DAY_YET);
  expect(withoutAskingAgain("Toh phir parso budhvaar hi theek rahega?", uncle, monday)).toBe(FIRM_DAY); // it said this 4 times out of 4
  expect(withoutAskingAgain("Toh kal tak ho jayega?", talk("Kab tak?", "Kal toh mushkil hai bhai"), monday)).toBe(FIRM_DAY);
  expect(withoutAskingAgain("तो मंगलवार तक हो जाएगा?", talk("कब तक?", "मंगलवार तक नहीं होगा।"), monday)).toMatch(/किस दिन तक/);
});
test("nor one they were asked about and never answered", () =>
  expect(withoutAskingAgain("Toh kal mangalvaar tak kaam taiyaar ho jayega?", talk("Kab tak?", "Seedhi par chadha hu", "Toh kal mangalvaar tak ho jayega?",
    "Kal? Maine toh kaha tha aaj hi chal raha hai, abhi kya badal diya?"), monday)).toBe(FIRM_DAY));
test.each([
  ["Toh mangalvaar pakka?", talk("Kab tak?", "Kal nahi hoga", "Toh kis din?", "Achha chalo mangalvaar tak kar dunga")], // they brought it up themselves
  ["Toh mangalvaar tak pakka, theek hai?", talk("Kab tak?", "Ho jayega", "Mangalvaar tak ho jayega?", "Haan ji, ho jayega")],
  ["Mangalvaar tak, theek hai. Kya main ek din pehle aapko yaad dila doon?", talk("Kab tak?", "Ho jayega", "Mangalvaar tak ho jayega?", "Dekhte hain")], // not a question about the day
  ["Toh mangalvaar tak ho jayega?", talk("Kab tak?", "Mangalvaar se pehle nahi hoga")],
  ["Mangalvaar nahi, toh kaun sa din theek rahega?", talk("Kab tak?", "Mangalvaar ko nahi hoga")],
  ["Toh kal tak pakka?", talk("Kab tak?", "Kal late shaam tak ho jayega")],
  ["Toh mangalvaar ke baad ho jayega?", talk("Kab tak?", "Mangalvaar ko nahi hoga")],
  ["Toh kal nahi, parso tak ho jayega?", talk("Kab tak?", "Kal nahi hoga")],
  ["Yeh kiske paas ruka hai?", uncle],
])("a fair question stays: %s", (reply, turns) => expect(withoutAskingAgain(reply, turns, monday)).toBeNull());

test("taking the reminder out can't turn a question into a day nobody gave", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test-key");
  const says = (content: string) => vi.stubGlobal("fetch", vi.fn(async () => Response.json({ choices: [{ message: { content } }] })));
  const variables = { customer_name: "Riya", task: "Bookshelf fitting", ...monday, call_type: "first", promise_history: "", customer_answer: "" };
  says("Kal mangalvaar ko ho jayega, theek hai? Kya main ek din pehle aapko yaad dila doon? [end]");
  expect(await nextReply(variables, talk("Kab tak?", "Kal wahan phir se ek rishtedaar ki shaadi hai, uske baad hi time nikal paunga."))).toEqual({ reply: FIRM_DAY, ended: false });
  expect(await nextReply(variables, talk("Kab tak?", "Kal pakka"))).toEqual({ reply: "Kal mangalvaar ko ho jayega, theek hai. Dhanyavaad.", ended: true });
  says("Toh kal mangalvaar ko ho jayega?");
  expect(await nextReply(variables, uncle)).toEqual({ reply: FIRM_DAY, ended: false });
  vi.unstubAllGlobals(); vi.unstubAllEnvs();
});
