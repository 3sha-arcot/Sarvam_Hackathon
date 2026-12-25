import { expect, test } from "vitest";
import { withoutOddReminder } from "./text-agent";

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
