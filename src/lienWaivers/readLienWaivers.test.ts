import { expect, it } from "vitest";
import { readLienWaivers } from "./readLienWaivers";

it.each(["unknown-november", "../pay-applications"])("finds no waiver for %s", async (payAppId) => {
  expect(await readLienWaivers(payAppId)).toEqual([]);
});
