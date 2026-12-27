import { z } from "zod";

/** Adds one to the counter with this name, and returns its new value. */
export type Count = (name: string) => Promise<number>;

const TWO_DAYS = 172_800;
const responseSchema = z.tuple([z.object({ result: z.number() }), z.object({ result: z.literal(1) })]);

/** Online, the app runs on several servers, so the counters live in one shared Redis database. */
export function redisCounter(url: string, token: string): Count {
  return async (name) => {
    const response = await fetch(`${url}/multi-exec`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      // The names contain the day, so an old counter is useless and Redis deletes it.
      body: JSON.stringify([["INCR", name], ["EXPIRE", name, TWO_DAYS]]),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`The usage counter answered ${response.status}`);
    const [{ result }] = responseSchema.parse(await response.json());
    return result;
  };
}

/** On a computer, a counter in memory is enough. */
export function memoryCounter(): Count {
  const values = new Map<string, number>();
  return async (name) => {
    const value = (values.get(name) ?? 0) + 1;
    values.set(name, value);
    return value;
  };
}
