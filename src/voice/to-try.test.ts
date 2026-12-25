import { expect, test } from "vitest";
import { toTry } from "./to-try";

const wiring = ["Wiring hi nahi hui.", "Electrician ke paas."];
const vague = ["Haan haan, ho jayega.", "Jaldi kar denge."];
const scripts = [wiring, vague];

test("starts with yes, then offers each way the call can go", () => {
  expect(toTry(scripts, [])).toEqual(["Haan, boliye."]);
  expect(toTry(scripts, ["Haan, boliye."])).toEqual([wiring[0], vague[0]]);
  expect(toTry(scripts, ["Kaun bol raha hai?"])).toEqual([wiring[0], vague[0]]); // they typed their own
});

test("after a choice, only what follows it", () => {
  expect(toTry(scripts, ["Haan, boliye.", wiring[0]])).toEqual([wiring[1]]);
  expect(toTry(scripts, ["Haan, boliye.", ...wiring])).toEqual([]);
  expect(toTry([], [])).toEqual([]);
});
