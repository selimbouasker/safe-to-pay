import { expect, it } from "vitest";
import { readPayApplication } from "./readPayApplication";

it("returns null for an unknown pay application", async () => {
  expect(await readPayApplication("unknown-november")).toBeNull();
});

it("never opens a file outside the pay applications", async () => {
  expect(await readPayApplication("../../package")).toBeNull();
});
