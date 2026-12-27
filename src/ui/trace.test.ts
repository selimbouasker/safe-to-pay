import { expect, it } from "vitest";
import { addToTrace, type Trace, type TraceEvent } from "./trace";

it("groups the calls by turn, and gives each result to its own call", () => {
  const events: TraceEvent[] = [
    { type: "turn" },
    { type: "call", id: "a", name: "read_pay_app", input: {} },
    { type: "call", id: "b", name: "get_lien_waivers", input: {} },
    { type: "result", id: "b", output: [], failed: false, ms: 20 },
    { type: "turn" },
    { type: "call", id: "c", name: "read_pay_app", input: {} },
  ];
  expect(events.reduce<Trace>(addToTrace, [])).toEqual([
    [
      { id: "a", name: "read_pay_app", input: {} },
      { id: "b", name: "get_lien_waivers", input: {}, result: { output: [], failed: false, ms: 20 } },
    ],
    [{ id: "c", name: "read_pay_app", input: {} }],
  ]);
});
