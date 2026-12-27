import { createHash } from "node:crypto";
import { PAY_APPLICATIONS } from "@/demo";
import { type Count, memoryCounter, redisCounter } from "./counter";

export const RUNS_PER_VISITOR = 5;
export const RUNS_PER_DAY = 100;

/** Says why this review cannot start, or null when it can. One run is one review per pay application. */
export async function refuseReview(visitor: string, now: Date, count: Count): Promise<string | null> {
  const day = now.toISOString().slice(0, 10);
  // The visitor comes first: a blocked visitor must not use up the runs of the others.
  if ((await count(`${day}:visitor:${hash(visitor)}`)) > RUNS_PER_VISITOR * PAY_APPLICATIONS.length) {
    return `You used your ${RUNS_PER_VISITOR} runs for today. Come back tomorrow.`;
  }
  if ((await count(`${day}:everyone`)) > RUNS_PER_DAY * PAY_APPLICATIONS.length) {
    return "This demo reached its limit for today. Come back tomorrow.";
  }
  return null;
}

/** Vercel writes this header itself, so a visitor cannot fake it. */
export function visitorOf(request: Request): string {
  return request.headers.get("x-vercel-forwarded-for") ?? "local";
}

let counter: Count | undefined;

/** The shared counter online, the one in memory on a computer. */
export function usageCounter(): Count {
  return (counter ??= chooseCounter());
}

function chooseCounter(): Count {
  const { KV_REST_API_URL, KV_REST_API_TOKEN, VERCEL } = process.env;
  if (KV_REST_API_URL && KV_REST_API_TOKEN) return redisCounter(KV_REST_API_URL, KV_REST_API_TOKEN);
  // Without a shared counter there is no real limit, so nothing runs online.
  if (VERCEL) throw new Error("KV_REST_API_URL and KV_REST_API_TOKEN are missing");
  return memoryCounter();
}

/** The address of a visitor is personal, so it is not written as it is. */
function hash(visitor: string): string {
  return createHash("sha256").update(visitor).digest("hex").slice(0, 32);
}
