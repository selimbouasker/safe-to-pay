import { readProcore } from "./client";

const PAGE_SIZE = 100;

/** Reads a whole list. Procore sends it page by page, and a missing page would hide an invoice or a contract. */
export async function readProcoreList(path: string): Promise<unknown[]> {
  const rows: unknown[] = [];
  for (let page = 1; ; page++) {
    const batch = await readProcore(`${path}&per_page=${PAGE_SIZE}&page=${page}`);
    if (!Array.isArray(batch)) throw new Error(`Procore did not send a list for ${path}`);
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) return rows;
  }
}
