import type { Findings, Records } from "./settle";

export type Review = { records: Records; findings: Findings & { summary: string } };

/** What the server sends to the page during a review, one JSON per line. */
export type ReviewEvent =
  /** The loop asks Claude what to do next. */
  | { type: "turn" }
  /** Claude asked for a tool, and our function starts. */
  | { type: "call"; id: string; name: string; input: unknown }
  /** Our function returned. This is its real answer and its real duration. */
  | { type: "result"; id: string; output: unknown; failed: boolean; ms: number }
  | { type: "review"; review: Review }
  | { type: "error"; message: string };
