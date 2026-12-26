type Entry = { result: Promise<unknown>; expiresAt: number };

const entries = new Map<string, Entry>();

/** Runs a slow reading once and reuses the answer, so the agent and the verdict see the same values. */
export function once<T>(key: string, run: () => Promise<T>, maxAgeMs = Number.POSITIVE_INFINITY): Promise<T> {
  const known = entries.get(key);
  if (known && known.expiresAt > Date.now()) return known.result as Promise<T>;
  const result = run();
  entries.set(key, { result, expiresAt: Date.now() + maxAgeMs });
  // A failure is not an answer: the next call tries again.
  result.catch(() => entries.delete(key));
  return result;
}
