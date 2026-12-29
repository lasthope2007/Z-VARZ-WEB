import { test, expect } from "vitest";
import { normalize, restore, matches, valid } from "../src/model";
test("normalizes writing variants and digits", () => {
  expect(normalize(" اِسكوات ۱۲٣ ")).toBe(normalize("اسکات123"));
  expect(normalize("زير بغل")).toBe(normalize("زیر‌بغل"));
  expect(matches(normalize("بارفیکس Pull-up"), "PULL UP")).toBe(true);
});
test("restores copies with independent keys and preserves removed IDs", () => {
  const raw = JSON.stringify({
    version: 1,
    plans: [{ title: "الف", items: [{ exercise: "0000", sets: 3, reps: 9 }] }],
  });
  expect(restore(raw)[0].id).not.toBe(restore(raw)[0].id);
  expect(restore(raw)[0].items[0].exercise).toBe("0000");
  for (const s of [
    "{}",
    raw.replace("0000", "abc"),
    raw.replace(":3", ":0"),
    raw.replace(":9", ":1.5"),
  ])
    expect(() => restore(s)).toThrow();
  expect([NaN, 0, -1, 1000, 3.1].some(valid)).toBe(false);
});
