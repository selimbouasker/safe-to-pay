import type { PayApplication, Subcontract } from "@/erp/erp";
import type { Email } from "@/email/draftEmail";
import { formatAmount } from "@/rules/format";
import type { Settlement } from "./settle";

/** Tells the subcontractor what is held and what to send. Returns null when nothing is held. */
export function draftPaymentEmail(
  application: PayApplication,
  subcontract: Subcontract,
  settlement: Settlement,
): Email | null {
  const heldLines = settlement.lines.filter((line) => line.holdReason);
  if (heldLines.length === 0) return null;

  const paragraphs = [
    "Hello,",
    `We reviewed pay application ${application.number} for ${subcontract.project}. ${describeAmounts(settlement)}`,
    "These lines are on hold:",
    toList(heldLines.map((line) => `${line.description}, ${formatAmount(line.amount)}: ${line.holdReason}.`)),
  ];
  if (settlement.insuranceProblems.length > 0) {
    paragraphs.push(
      "Please send an updated certificate of insurance that covers these points:",
      toList(
        settlement.insuranceProblems.map(
          (check) => `${check.coverage}, ${check.label}: ${check.found}. Required: ${check.required}.`,
        ),
      ),
    );
  }
  paragraphs.push("Reply to this email if you have a document we are missing.", "Thank you,");

  return {
    subject: `Pay application ${application.number}, ${subcontract.subcontractor}: ${formatAmount(settlement.onHold)} on hold`,
    body: paragraphs.join("\n\n"),
  };
}

function describeAmounts({ safeToPay, onHold }: Settlement): string {
  const held = `${formatAmount(onHold)} is on hold, after retainage.`;
  return safeToPay > 0 ? `${formatAmount(safeToPay)} is ready for approval and ${held}` : held;
}

function toList(entries: string[]): string {
  return entries.map((entry) => `- ${entry}`).join("\n");
}
