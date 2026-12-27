import { expect, test } from "vitest";
import { labels, recordProblem } from "./labels";

const failed = (name: string) => Object.assign(new Error("failed"), { name });

test("a blocked or missing microphone says to type, not to try again", () => {
  for (const words of [labels["en-IN"], labels["hi-IN"]]) {
    for (const name of ["NotAllowedError", "NotFoundError"]) {
      expect(recordProblem(failed(name), words)).toBe(words.noMic);
    }
    expect(words.noMic).not.toBe(words.error);
  }
  // Languages without their own sentence yet ask them to type.
  expect(recordProblem(failed("NotAllowedError"), labels["kn-IN"])).toBe(labels["kn-IN"].type);
});

test("any other failure can still be tried again", () => {
  expect(recordProblem(failed("NotReadableError"), labels["en-IN"])).toBe(labels["en-IN"].error);
});
