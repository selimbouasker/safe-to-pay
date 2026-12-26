import { expect, it } from "vitest";
import { sameText } from "./compare";

it.each([
  ["Harborline Electric, LLC", "HARBORLINE ELECTRIC LLC", true],
  ["Harborline Electric LLC", "Tall Pine Roofing LLC", false],
  ["\u00c9lan Electric", "lan Electric", false],
  ["", "", false],
  ["...", "---", false],
])("compares %j and %j", (a, b, same) => {
  expect(sameText(a, b)).toBe(same);
});
