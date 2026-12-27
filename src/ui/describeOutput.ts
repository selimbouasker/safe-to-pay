import type { ToolOutputs } from "@/agent/agent";
import { usd } from "@/documents/usd";

type Describe = { [Name in keyof ToolOutputs]: (output: Exclude<ToolOutputs[Name], { error: string }>) => string };

const DESCRIBE: Describe = {
  read_pay_app: ({ lines, summary, mathProblems }) =>
    `${usd(summary.paymentDue)} requested, ${lines.length} lines, ${mathProblems.length === 0 ? "the math is right" : "the math is wrong"}`,
  get_lien_waivers: (waivers) =>
    waivers.length === 0 ? "None received" : waivers.map(({ type, amount }) => `${usd(amount)} ${type.split(" ")[0]}`).join(", "),
  get_subcontract: ({ total, lines, signed }) =>
    `${usd(total)}, ${lines.length} parts, ${signed ? "signed" : "not signed"}`,
  get_billing_history: ({ invoices, approvedToDate }) =>
    `${invoices.length} approved invoice${invoices.length === 1 ? "" : "s"}, ${usd(approvedToDate)}`,
  find_change_orders: (orders) =>
    orders.length === 0
      ? "None"
      : orders.map(({ number, amount, signed }) => `${number} ${usd(amount)} ${signed ? "signed" : "not signed"}`).join("; "),
  check_insurance: ({ insured, checks }) => {
    const problems = checks.filter(({ status }) => status === "not_met" || status === "missing").length;
    return insured ? `All ${checks.length} requirements met` : `${problems} of ${checks.length} requirements not met`;
  },
  submit_findings: ({ changeOrderMatches, holds }) => {
    const numbers = changeOrderMatches.map((match) => match.changeOrderNumber).join(", ");
    const links = numbers ? `Extra work linked to ${numbers}` : "No extra work";
    return holds.length > 0 ? `${links}, ${holds.length} more to hold` : links;
  },
};

/** One line that says what a tool really returned. */
export function describeOutput(name: string, output: unknown): string {
  if (typeof output === "object" && output !== null && "error" in output) return String(output.error);
  // The server sends the output of the tool with this name, so its type is known.
  const describe = DESCRIBE[name as keyof ToolOutputs] as ((output: unknown) => string) | undefined;
  return describe ? describe(output) : "";
}
