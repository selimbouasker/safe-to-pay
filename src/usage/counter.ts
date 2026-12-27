import { createClient } from "@redis/client";

/** Adds one to the counter with this name, and returns its new value. */
export type Count = (name: string) => Promise<number>;

const TWO_DAYS = 172_800;

/** Online, the app runs on several servers, so the counters live in one shared Redis database. */
export function redisCounter(url: string): Count {
  return async (name) => {
    // One short connection per count: a server that sleeps would lose an open one.
    const client = createClient({ url, socket: { connectTimeout: 5000, socketTimeout: 5000, reconnectStrategy: false } });
    client.on("error", (error) => console.error("Redis failed", error));
    await client.connect();
    try {
      // The names contain the day, so an old counter is useless and Redis deletes it.
      const [value] = await client.multi().incr(name).expire(name, TWO_DAYS).exec();
      return Number(value);
    } finally {
      client.destroy();
    }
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
