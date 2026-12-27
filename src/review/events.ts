import type { Findings, Records } from "./settle";

export type Review = { records: Records; findings: Findings & { summary: string } };

/** What the server sends to the page during a review, one JSON per line. */
export type ReviewEvent =
  | { type: "tool"; name: string; status: "running" | "done" | "failed" }
  | { type: "review"; review: Review }
  | { type: "error"; message: string };
