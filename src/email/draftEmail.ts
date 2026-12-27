import { usd } from "@/documents/usd";
import type { Settlement } from "@/review/settle";

export type Email = { subject: string; body: string };

type Application = { number: number; subcontractor: string; project: string };

/** Tells the sub what is on hold and what to send. Returns null when everything is paid. Nothing is sent. */
export function draftEmail({ number, subcontractor, project }: Application, settlement: Settlement): Email | null {
  const { requested, safeToPay, onHold, problems, lines } = settlement;
  if (onHold === 0) return null;
  const held = lines
    .filter((line) => line.holdReason)
    .map((line) => `${line.description}, ${usd(line.amount)} billed: ${line.holdReason}`);
  return {
    subject: `Pay application ${number}, ${subcontractor}: ${usd(onHold)} on hold`,
    body: [
      "Hello,",
      `We reviewed pay application ${number} for ${project}. You requested ${usd(requested)} after retainage. ${
        safeToPay > 0 ? `We can approve ${usd(safeToPay)}.` : "We cannot approve it yet."
      }`,
      "On hold:",
      [...problems, ...held].map((entry) => `- ${entry}.`).join("\n"),
      safeToPay > 0
        ? `Please send a revised pay application and a new conditional waiver, both for ${usd(safeToPay)}. The rest can be billed again once it is solved.`
        : "Please send us the missing or corrected documents, and we will review your request again.",
      "Thank you,\nCedar Ridge Builders Inc.",
    ].join("\n\n"),
  };
}
