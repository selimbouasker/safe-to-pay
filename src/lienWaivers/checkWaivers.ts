import { usd } from "@/documents/usd";
import type { LienWaiver } from "./schema";

type Payment = { amount: number; periodEnd: string };

type Expected = {
  subcontractor: string;
  /** What the sub asks now, not what we will approve: the sub cannot know our result. */
  request: Payment;
  /** Null on a first pay application. */
  lastPayment: Payment | null;
};

/** Lists what is wrong with the waivers of a pay application. An empty list means both are fine. */
export function checkWaivers(waivers: LienWaiver[], { subcontractor, request, lastPayment }: Expected): string[] {
  const problems = checkOne("conditional", "this payment", waivers, subcontractor, request);
  if (lastPayment) problems.push(...checkOne("unconditional", "the last payment", waivers, subcontractor, lastPayment));
  return problems;
}

function checkOne(
  kind: "conditional" | "unconditional",
  purpose: string,
  waivers: LienWaiver[],
  subcontractor: string,
  payment: Payment,
): string[] {
  const name = `The ${kind} waiver for ${purpose}`;
  const sameKind = waivers.filter((waiver) => waiver.type === `${kind} progress`);
  const waiver = sameKind.find((candidate) => candidate.throughDate === payment.periodEnd) ?? sameKind[0];
  if (!waiver) return [`${name} is missing`];
  const problems: string[] = [];
  if (simplify(waiver.claimant) !== simplify(subcontractor))
    problems.push(`${name} is from ${waiver.claimant}, not ${subcontractor}`);
  if (Math.abs(waiver.amount - payment.amount) >= 0.01)
    problems.push(`${name} is for ${usd(waiver.amount)}, not ${usd(payment.amount)}`);
  if (waiver.throughDate < payment.periodEnd)
    problems.push(`${name} covers the work until ${waiver.throughDate}, not ${payment.periodEnd}`);
  if (!waiver.signedOn) problems.push(`${name} is not signed`);
  return problems;
}

/** "Harborline Electric, LLC" and "Harborline Electric LLC" are the same company. */
function simplify(company: string): string {
  return company.toLowerCase().replace(/[^a-z0-9]/g, "");
}
