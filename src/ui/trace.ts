import type { ReviewEvent } from "@/review/events";

export type ToolCall = {
  id: string;
  name: string;
  input: unknown;
  /** Missing while the function is still running. */
  result?: { output: unknown; failed: boolean; ms: number };
};

/** Everything the agent did: for each turn of its loop, the tools it asked for. */
export type Trace = ToolCall[][];

export type TraceEvent = Extract<ReviewEvent, { type: "turn" | "call" | "result" }>;

export function addToTrace(trace: Trace, event: TraceEvent): Trace {
  if (event.type === "turn") return [...trace, []];
  if (event.type === "call") {
    const { id, name, input } = event;
    return [...trace.slice(0, -1), [...(trace.at(-1) ?? []), { id, name, input }]];
  }
  const { id, output, failed, ms } = event;
  return trace.map((turn) => turn.map((call) => (call.id === id ? { ...call, result: { output, failed, ms } } : call)));
}
