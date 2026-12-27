import { agent } from "@/agent/agent";
import type { Review, ReviewEvent } from "./events";
import { loadRecords } from "./loadRecords";

/** Lets the agent investigate one pay application, and reports each turn of its loop. */
export async function reviewPayApplication(payAppId: string, report: (event: ReviewEvent) => void): Promise<Review> {
  const { steps } = await agent.generate({
    prompt: `Check the pay application ${payAppId}.`,
    onStepStart: () => report({ type: "turn" }),
    onToolExecutionStart: ({ toolCall: { toolCallId, toolName, input } }) =>
      report({ type: "call", id: toolCallId, name: toolName, input }),
    onToolExecutionEnd: ({ toolCall, toolOutput, toolExecutionMs }) => {
      const failed = toolOutput.type !== "tool-result";
      // The details of a failure stay on the server.
      if (failed) console.error(`${toolCall.toolName} failed`, toolOutput);
      report({
        type: "result",
        id: toolCall.toolCallId,
        output: failed ? null : toolOutput.output,
        failed,
        ms: toolExecutionMs,
      });
    },
  });
  const [findings] = steps
    .flatMap((step) => step.staticToolResults)
    .flatMap((result) => (result.toolName === "submit_findings" ? [result.output] : []));
  if (!findings) throw new Error(`The agent did not finish the review of ${payAppId}`);
  return { findings, records: await loadRecords(payAppId) };
}
