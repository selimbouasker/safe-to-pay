import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readProcore } from "./client";

const token = () => Response.json({ access_token: "pass", expires_in: 5400 });
const tooFast = () => new Response("", { status: 429, headers: { "x-rate-limit-reset": String(Date.now() / 1000 + 3) } });

/** Answers the login, then gives the prepared answers one by one. */
function procoreAnswers(...answers: (() => Response)[]) {
  const reads: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.includes("/oauth/token")) return token();
    reads.push(url);
    return answers.shift()!();
  });
  return reads;
}

beforeEach(() => {
  vi.useFakeTimers();
  for (const name of ["PROCORE_COMPANY_ID", "PROCORE_CLIENT_ID", "PROCORE_CLIENT_SECRET"]) vi.stubEnv(name, "x");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("asks Procore once for the same address, then again after a minute", async () => {
  const reads = procoreAnswers(() => Response.json("old"), () => Response.json("new"));
  expect(await Promise.all([readProcore("/a"), readProcore("/a")])).toEqual(["old", "old"]);
  expect(reads).toHaveLength(1);
  vi.advanceTimersByTime(61_000);
  expect(await readProcore("/a")).toBe("new");
});

it("waits and tries again when Procore says it is too fast", async () => {
  procoreAnswers(tooFast, () => Response.json("read"));
  const reading = readProcore("/b");
  await vi.advanceTimersByTimeAsync(5_000);
  expect(await reading).toBe("read");
});

it("gives up after three refusals", async () => {
  procoreAnswers(tooFast, tooFast, tooFast);
  const reading = expect(readProcore("/c")).rejects.toThrow("Procore answered 429");
  await vi.advanceTimersByTimeAsync(30_000);
  await reading;
});
