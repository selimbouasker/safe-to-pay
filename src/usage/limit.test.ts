import { afterEach, expect, test, vi } from "vitest";
import { type Count, memoryCounter, redisCounter } from "./counter";
import { refuseReview } from "./limit";

const TODAY = new Date("2026-12-26T10:00:00Z");
const TOMORROW = new Date("2026-12-27T10:00:00Z");

async function review(times: number, visitor: string, count: Count, now = TODAY) {
  let answer: string | null = null;
  for (let i = 0; i < times; i++) answer = await refuseReview(visitor, now, count);
  return answer;
}

afterEach(() => vi.unstubAllGlobals());

test("a visitor gets 5 runs of 3 reviews a day", async () => {
  const count = memoryCounter();
  expect(await review(15, "a", count)).toBeNull();
  expect(await review(1, "a", count)).toContain("your 5 runs");
  expect(await review(1, "b", count)).toBeNull();
  expect(await review(1, "a", count, TOMORROW)).toBeNull();
});

test("everyone together gets 100 runs a day", async () => {
  const count = memoryCounter();
  for (let visitor = 0; visitor < 20; visitor++) expect(await review(15, `v${visitor}`, count)).toBeNull();
  expect(await review(1, "late", count)).toContain("limit for today");
});

test("a blocked visitor does not use the runs of the others", async () => {
  const count = memoryCounter();
  await review(1000, "a", count);
  expect(await review(1, "b", count)).toBeNull();
});

test("the address of the visitor is never stored", async () => {
  const names: string[] = [];
  await refuseReview("203.0.113.7", TODAY, async (name) => names.push(name));
  expect(names.join()).not.toContain("203.0.113.7");
});

test("the shared counter reads the answer of Redis", async () => {
  vi.stubGlobal("fetch", async () => Response.json([{ result: 4 }, { result: 1 }]));
  expect(await redisCounter("https://redis.test", "token")("x")).toBe(4);
});

test("the shared counter fails when Redis refuses", async () => {
  vi.stubGlobal("fetch", async () => Response.json([{ error: "ERR" }, { result: 0 }]));
  await expect(redisCounter("https://redis.test", "token")("x")).rejects.toThrow();
  vi.stubGlobal("fetch", async () => Response.json({ error: "no" }, { status: 401 }));
  await expect(redisCounter("https://redis.test", "token")("x")).rejects.toThrow("401");
});
