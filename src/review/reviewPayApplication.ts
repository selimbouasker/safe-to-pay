import { agent } from "@/agent/agent";
import type { Review, ReviewEvent } from "./events";
import { loadRecords } from "./loadRecords";

/** Lets the agent investigate one pay application, and reports each tool it uses. */
export async function reviewPayApplication(payAppId: string, report: (event: ReviewEvent) => void): Promise<Review> {
  const { steps } = await agent.generate({
    prompt: `Check the pay application ${payAppId}.`,
    onToolExecutionStart: ({ toolCall }) => report({ type: "tool", name: toolCall.toolName, status: "running" }),
    onToolExecutionEnd: ({ toolCall, toolOutput }) =>
      report({ type: "tool", name: toolCall.toolName, status: toolOutput.type === "tool-result" ? "done" : "failed" }),
  });
  const [findings] = steps
    .flatMap((step) => step.staticToolResults)
    .flatMap((result) => (result.toolName === "submit_findings" ? [result.output] : []));
  if (!findings) throw new Error(`The agent did not finish the review of ${payAppId}`);
  return { findings, records: await loadRecords(payAppId) };
}
