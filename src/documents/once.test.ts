import { expect, it, vi } from "vitest";
import { once } from "./once";

it("reads once, even when asked twice at the same time", async () => {
  const run = vi.fn(async () => "read");
  expect(await Promise.all([once("a", run), once("a", run)])).toEqual(["read", "read"]);
  expect(run).toHaveBeenCalledTimes(1);
});

it("tries again after a failure", async () => {
  const run = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValue("read");
  await expect(once("b", run)).rejects.toThrow("down");
  expect(await once("b", run)).toBe("read");
});
