import { expect, test } from "vitest";
import { fakeReply, withoutOddReminder } from "./text-agent";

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
