import { agent } from "@/agent/agent";
import { loadRecords } from "./loadRecords";
import { settle } from "./settle";

/** Lets the agent investigate one pay application, then calculates the proposed verdict. */
export async function reviewPayApplication(payAppId: string) {
  const { steps } = await agent.generate({ prompt: `Check the pay application ${payAppId}.` });
  const [findings] = steps
    .flatMap((step) => step.staticToolResults)
    .flatMap((result) => (result.toolName === "submit_findings" ? [result.output] : []));
  if (!findings) throw new Error(`The agent did not finish the review of ${payAppId}`);
  const records = await loadRecords(payAppId);
  return { records, findings, settlement: settle(records, findings), steps };
}
