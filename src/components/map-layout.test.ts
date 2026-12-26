import { expect, test } from "vitest";
import { chainOf, layoutMap, walk } from "./map-layout";

const t = (id: string, blockedBy: string | null = null) => ({ id, blockedBy });
const at = (l: ReturnType<typeof layoutMap>, id: string) => l.spots.find((s) => s.id === id)!;
/** No two pages in one place. */
function clear(l: ReturnType<typeof layoutMap>) {
  for (const a of l.spots) for (const b of l.spots) if (a.id < b.id && a.y === b.y) expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual(1);
}

test("the kitchen chain hangs in one column, with what holds it up at the bottom", () => {
  const l = layoutMap([t("cabinets", "wiring"), t("wiring", "switches"), t("switches")]);
  expect(["cabinets", "wiring", "switches"].map((id) => at(l, id))).toEqual([
    { id: "cabinets", x: 0, y: 0 }, { id: "wiring", x: 0, y: 1 }, { id: "switches", x: 0, y: 2 }]);
  expect(l).toMatchObject({ columns: 1, rows: 3 });
});
test("tasks that share a blocker sit side by side above it", () => {
  const l = layoutMap([t("a", "root"), t("b", "root"), t("c", "b"), t("d", "b"), t("root"), t("alone")]);
  clear(l);
  expect(at(l, "root").y).toBeGreaterThan(at(l, "a").y);
  expect(at(l, "b").x).toBe((at(l, "c").x + at(l, "d").x) / 2);
  expect(l.spots).toHaveLength(6);
});
test.each([
  ["two people waiting for each other", [t("a", "b"), t("b", "a")]],
  ["three in a circle", [t("a", "b"), t("b", "c"), t("c", "a")]],
  ["someone outside a circle", [t("x", "a"), t("a", "b"), t("b", "a"), t("y", "x")]],
])("%s: everybody appears once, and one thread closes the circle", (_, tasks) => {
  const l = layoutMap(tasks);
  clear(l);
  expect(new Set(l.spots.map((s) => s.id)).size).toBe(tasks.length);
  expect(l.spots).toHaveLength(tasks.length);
  expect(l.threads.filter((x) => x.loop)).toHaveLength(1);
});
test("a blocker that isn't on the board, or the task itself, draws no thread", () => {
  expect(layoutMap([t("a", "gone"), t("b", "b")]).threads).toEqual([]);
});
test("30 random boards never put two pages in one place", () => {
  let n = 7;
  const random = () => (n = (n * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 30; i++) {
    const tasks = Array.from({ length: 14 }, (_, k) => t(`t${k}`, random() < 0.75 ? `t${Math.floor(random() * 14)}` : null));
    const l = layoutMap(tasks);
    expect(l.spots).toHaveLength(14);
    clear(l);
  }
});
test("a chain is everything above and below, and nothing beside", () => {
  const tasks = [t("a", "r"), t("b", "r"), t("c", "b"), t("r"), t("z")];
  expect([...chainOf(tasks, "b")].toSorted()).toEqual(["b", "c", "r"]);
  expect([...chainOf([t("a", "b"), t("b", "a")], "a")].toSorted()).toEqual(["a", "b"]);
});
test("arrow keys follow the thread", () => {
  const l = layoutMap([t("a", "r"), t("b", "r"), t("r")]);
  expect(walk(l, "a", "ArrowDown")).toBe("r");
  expect(walk(l, "r", "ArrowUp")).toBe("a");
  expect(walk(l, "a", "ArrowRight")).toBe("b");
  expect(walk(l, "a", "ArrowLeft")).toBeNull();
});
