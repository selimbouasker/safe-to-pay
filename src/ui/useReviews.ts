import { useState } from "react";
import type { Review, ReviewEvent } from "@/review/events";
import { addToTrace, type Trace } from "./trace";

export type ReviewState =
  | { step: "waiting" }
  | { step: "running"; trace: Trace }
  | { step: "done"; review: Review; trace: Trace }
  | { step: "failed"; message: string };

const WAITING: ReviewState = { step: "waiting" };
const FAILED: ReviewState = { step: "failed", message: "The connection was lost. Try again." };

/** Runs the reviews and keeps their state, by pay application id. */
export function useReviews() {
  const [states, setStates] = useState<Record<string, ReviewState>>({});

  async function run(id: string) {
    const update = (change: (state: ReviewState) => ReviewState) =>
      setStates((all) => ({ ...all, [id]: change(all[id] ?? WAITING) }));

    update(() => ({ step: "running", trace: [] }));
    try {
      const response = await fetch(`/api/review?payApp=${id}`, { method: "POST" });
      if (!response.ok || !response.body) {
        const { error } = (await response.json()) as { error: string };
        return update(() => ({ step: "failed", message: error }));
      }
      for await (const event of readEvents(response.body)) update((state) => applyEvent(state, event));
    } catch {
      update(() => FAILED);
    }
    // The stream ended without a result.
    update((state) => (state.step === "running" ? FAILED : state));
  }

  return { stateOf: (id: string) => states[id] ?? WAITING, run };
}

function applyEvent(state: ReviewState, event: ReviewEvent): ReviewState {
  const trace = state.step === "running" ? state.trace : [];
  if (event.type === "review") return { step: "done", review: event.review, trace };
  if (event.type === "error") return { step: "failed", message: event.message };
  return { step: "running", trace: addToTrace(trace, event) };
}

/** The server sends one JSON per line, and a line can arrive in several pieces. */
async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ReviewEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    const lines = (rest + decoder.decode(value, { stream: true })).split("\n");
    rest = lines.pop() ?? "";
    for (const line of lines) yield JSON.parse(line) as ReviewEvent;
  }
}
