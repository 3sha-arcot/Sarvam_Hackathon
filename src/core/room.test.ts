import { test, expect } from "vitest";
import { KITCHEN, OTHERS } from "../components/fixtures";
import { advance, chain, earliest, type Meeting } from "./room";

test("a meeting walks the existing dependency chain down, then sets dates upwards", () => {
  const path = chain(KITCHEN.you.tasks, "cabinets")!;
  expect(path.people.map(t => t.id)).toEqual(["cabinets", "wiring"]);
  expect(path.decision?.id).toBe("switches");
  const r: Meeting = { today: "2026-12-31", turn: 1, phase: "ask", lines: [],
    seats: ["Owner","Carpenter","Electrician"].map(name => ({ name, job: name, lang: "en-IN", joined: true, sample: false })) };
  advance(r, "Waiting on wiring", null, false);
  expect(r.turn).toBe(2);
  advance(r, "Where do the switches go?", null, true);
  expect(r.turn).toBe(0);
  advance(r, "By the fridge", null, false);
  expect(r.turn).toBe(2);
  expect(advance(r, "Friday", "2027-01-01", false)).toBe(true);
  expect(earliest(r)).toBe("2027-01-01");
  expect(advance(r, "Today", r.today, false)).toBe(false);
  expect(r.turn).toBe(1);
  expect(advance(r, "Friday", "2027-01-01", false)).toBe(true);
  expect(r.phase).toBe("review");
  expect(r.lines).toHaveLength(5);
});
test("unresolved loops and incomplete chains cannot produce a room", () => {
  expect(chain(OTHERS.loop.tasks, "cabinets")).toBeNull();
  expect(chain(KITCHEN.you.tasks.slice(0,1), "cabinets")).toBeNull();
});
