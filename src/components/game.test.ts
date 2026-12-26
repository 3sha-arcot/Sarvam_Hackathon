import { expect, test } from "vitest";
import type { CallResult } from "@/contracts/types";
import { bahanaPayload, buildGameCard, ROLES } from "./game";

const makeResult = (overrides: Partial<CallResult> = {}): CallResult => ({
  callId: "call-1",
  outcome: "ask_who_is_blocking",
  proposal: null,
  state: { today: "2026-12-26", kind: "game", tasks: [], promises: [], plan: {}, root: {} },
  understanding: {
    reply: "blocked",
    p: 0.92,
    stuckWith: "supplier",
    stuckP: 0.9,
    day: { word: null, inDays: null, dayOfMonth: null, tense: "unclear" },
    reason: "Waiting on fabric",
    blockerTitle: "Fabric",
    blockerContact: "Supplier",
    question: null,
    nudgeOk: null,
    quote: "  Kapda nahi aaya bhaiya  ",
  },
  ...overrides,
});

test("lists all three roles with sample suggestions", () => {
  expect(ROLES.map((r) => r.role)).toEqual(["tailor", "carpenter", "ac_mechanic"]);
  for (const role of ROLES) expect(role.suggestions.length).toBeGreaterThan(0);
});

test("builds escaped and pinned-down game cards", () => {
  expect(buildGameCard(makeResult())).toEqual({
    verdict: "escaped",
    heading: "You escaped",
    hinglish: "Bach gaye",
    title: "Kapda Nahi Aaya Champion",
    quote: "Kapda nahi aaya bhaiya",
  });
  expect(buildGameCard(makeResult({ outcome: "save_new_date" }))).toMatchObject({
    verdict: "pinned_down",
    heading: "Pinned down",
    hinglish: "Pakde gaye",
    title: "Date Pakdi Gayi",
  });
  expect(buildGameCard(makeResult({ outcome: "check_with_you" }))).toBeNull();
});

test("builds bahana submission only with explicit consent and non-empty quote", () => {
  const result = makeResult();
  expect(bahanaPayload(result, false)).toBeNull();
  expect(bahanaPayload(result, true)).toEqual({
    words: "Kapda nahi aaya bhaiya",
    label: "blocked",
    consent: true,
  });
  expect(bahanaPayload(makeResult({
    understanding: { ...result.understanding, quote: "   " },
  }), true)).toBeNull();
});
