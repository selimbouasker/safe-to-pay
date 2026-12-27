import { sameText } from "@/documents/compare";
import { usd } from "@/documents/usd";
import type { InsuranceCheck } from "@/insurance/checkInsurance";
import { checkWaivers } from "@/lienWaivers/checkWaivers";
import type { LienWaiver } from "@/lienWaivers/schema";
import type { ReadPayApplication } from "@/payApplications/readPayApplication";
import type { BillingHistory } from "@/procore/billing";
import type { ChangeOrder } from "@/procore/changeOrders";
import type { Subcontract } from "@/procore/subcontracts";

/** What the agent concludes. It links extra work to change orders and can hold a line. It cannot release money. */
export type Findings = {
  changeOrderMatches: { item: string; changeOrderNumber: string; reason: string }[];
  holds: { item: string; reason: string }[];
};

/** What the project manager (PM) saw on site. */
export type PmAnswers = {
  /** Real progress of each billed contract line, in percent, by item number. A missing item is not answered yet. */
  progress: Record<string, number>;
  /** Null until the PM answers "Do you approve all the extra work?" */
  extraWorkApproved: boolean | null;
};

export const NO_ANSWERS: PmAnswers = { progress: {}, extraWorkApproved: null };

export type Records = {
  payApplication: ReadPayApplication;
  subcontract: Subcontract;
  billing: BillingHistory;
  changeOrders: ChangeOrder[];
  insurance: InsuranceCheck | null;
  waivers: (LienWaiver & { file: string })[];
};

export type SettledLine = {
  item: string;
  description: string;
  /** Billed this month, before retainage. */
  amount: number;
  /** Part of the amount that is safe to pay. */
  safeAmount: number;
  isExtraWork: boolean;
  /** Progress claimed by the sub, in percent. */
  claimedPercent: number;
  /** Null when the whole line is safe to pay. */
  holdReason: string | null;
  /** Something the PM must know, even when the line is paid. */
  warning: string | null;
  /** Page of the contract or of the change order in Procore. Null when nothing was found. */
  source: string | null;
};

/** Totals are after retainage: what would really be paid. */
export type Settlement = {
  verdict: "Approve" | "Approve in part" | "Hold";
  requested: number;
  safeToPay: number;
  onHold: number;
  lines: SettledLine[];
  /** Problems that hold the whole payment, such as an expired insurance. */
  problems: string[];
  /** False while the PM still has something to answer. */
  isFinal: boolean;
};

type Line = ReadPayApplication["lines"][number];

/** Calculates the verdict: proposed before the PM's answers, final after. Same input, same result: no AI here. */
export function settle(records: Records, findings: Findings, answers: PmAnswers = NO_ANSWERS): Settlement {
  const lines = records.payApplication.lines
    .filter((line) => line.thisPeriod !== 0 || line.storedMaterials !== 0)
    .map((line) => settleLine(line, records, findings, answers));
  const requested = records.payApplication.summary.paymentDue;
  const payable = sum(lines.map((line) => line.safeAmount));
  const net = toCents(payable * (1 - records.subcontract.retainageRate));

  const problems = [...findProblems(records), ...findUnknownHolds(records, findings)];
  if (net - requested >= 0.01) problems.push(`The lines give ${usd(net)}, more than the payment requested`);
  const safeToPay = problems.length > 0 ? 0 : net;
  const onHold = toCents(requested - safeToPay);
  const verdict = safeToPay <= 0 ? "Hold" : onHold === 0 ? "Approve" : "Approve in part";
  const isFinal = problems.length > 0 || lines.every((line) => isAnswered(line, answers));
  return { verdict, requested, safeToPay, onHold, lines, problems, isFinal };
}

function isAnswered(line: SettledLine, answers: PmAnswers): boolean {
  return line.isExtraWork ? answers.extraWorkApproved !== null : answers.progress[line.item] !== undefined;
}

function settleLine(line: Line, records: Records, findings: Findings, answers: PmAnswers): SettledLine {
  const contractLine = records.subcontract.lines.find(
    (entry) => entry.item === line.item && sameText(entry.description, line.description),
  );
  const { source, problem, warning } = contractLine
    ? { source: records.subcontract.source, problem: checkContractLine(line, contractLine.value, records), warning: null }
    : checkExtraWork(line, records, findings, answers);
  // raccourci: stored materials are always held. To pay them, compare with the materials of the last invoice.
  const stored = line.storedMaterials !== 0 ? "Stored materials must be checked by hand" : null;
  const agentHold = findings.holds.find((hold) => hold.item === line.item)?.reason;
  const hold = problem ?? stored ?? agentHold;
  const progress = contractLine && answers.progress[line.item];
  const done = hold || progress === undefined ? line.thisPeriod : earnedThisMonth(line, contractLine!.value, progress);
  return {
    item: line.item,
    description: line.description,
    amount: line.thisPeriod,
    safeAmount: hold ? 0 : done,
    isExtraWork: !contractLine,
    claimedPercent: Math.round(((line.billedBefore + line.thisPeriod) / (contractLine?.value ?? line.scheduledValue)) * 100),
    holdReason: hold ?? (done < line.thisPeriod ? `The project manager sees ${progress}% done` : null),
    warning,
    source,
  };
}

/** Example: 60% of $100,000 is done and $40,000 was already billed, so $20,000 can be paid. */
function earnedThisMonth(line: Line, price: number, percent: number): number {
  const earned = toCents((price * percent) / 100) - line.billedBefore;
  return Math.min(Math.max(earned, 0), line.thisPeriod);
}

function checkContractLine(line: Line, price: number, { billing }: Records): string | null {
  const billed = billing.lines.find((entry) => entry.changeOrderId === null && entry.item === line.item);
  return checkPrevious(line, billed?.billedToDate ?? 0) ?? checkPrice(line.billedBefore + line.thisPeriod, price);
}

type ExtraWorkCheck = { source: string | null; problem: string | null; warning: string | null };

/** Work outside the contract needs a change order: signed, or approved by the PM after a warning. */
function checkExtraWork(line: Line, records: Records, findings: Findings, answers: PmAnswers): ExtraWorkCheck {
  const matches = findings.changeOrderMatches;
  const number = matches.find((match) => match.item === line.item)?.changeOrderNumber;
  const order = records.changeOrders.find((entry) => entry.number === number);
  if (!order) return { source: null, problem: "No change order found for this extra work", warning: null };

  // Two lines can point to the same change order: together, they must fit in it.
  const items = matches.filter((match) => match.changeOrderNumber === number).map((match) => match.item);
  const sameOrder = records.payApplication.lines.filter((entry) => items.includes(entry.item));
  const billed = records.billing.lines.filter((entry) => entry.changeOrderId === order.id);
  const unsigned = order.signed ? null : `Change order ${order.number} is not signed`;
  return {
    source: order.source,
    problem:
      (order.refusedAs ? `Change order ${order.number} is marked "${order.refusedAs}" in Procore` : null) ??
      checkOrderPrice(line, order) ??
      checkPrevious(line, sum(billed.map((entry) => entry.billedToDate))) ??
      checkPrice(sum(sameOrder.map((entry) => entry.billedBefore + entry.thisPeriod)), order.amount) ??
      (answers.extraWorkApproved === false ? "The project manager did not approve the extra work" : null) ??
      (answers.extraWorkApproved ? null : unsigned),
    warning: unsigned,
  };
}

/** The agent makes the link, so code confirms it: the price must be the one of the change order. */
function checkOrderPrice(line: Line, order: ChangeOrder): string | null {
  if (sameAmount(line.scheduledValue, order.amount)) return null;
  return `The price is ${usd(line.scheduledValue)} here, ${usd(order.amount)} on change order ${order.number}`;
}

function checkPrevious(line: Line, inProcore: number): string | null {
  if (sameAmount(line.billedBefore, inProcore)) return null;
  return `Previous billing is ${usd(line.billedBefore)} here, ${usd(inProcore)} in Procore`;
}

function checkPrice(billedToDate: number, price: number): string | null {
  return billedToDate - price >= 0.01 ? `Billed ${usd(billedToDate)} for an agreed price of ${usd(price)}` : null;
}

function findProblems(records: Records): string[] {
  const { payApplication, subcontract, billing, insurance, waivers } = records;
  const { summary } = payApplication;
  const problems = [...payApplication.mathProblems, ...checkItems(payApplication.lines)];
  if (!sameText(payApplication.subcontractor, subcontract.subcontractor))
    problems.push(`The contract is with ${subcontract.subcontractor}, not ${payApplication.subcontractor}`);
  if (!subcontract.signed) problems.push("The contract is not signed");
  if (!sameAmount(summary.originalContractSum, subcontract.total))
    problems.push(`Contract price: ${usd(summary.originalContractSum)} here, ${usd(subcontract.total)} in Procore`);
  if (!payApplication.signedOn) problems.push("The pay application is not signed");
  if (!sameAmount(summary.previousPayments, billing.approvedToDate))
    problems.push(`Previous payments: ${usd(summary.previousPayments)} here, ${usd(billing.approvedToDate)} in Procore`);
  const retainage = toCents(summary.completedToDate * subcontract.retainageRate);
  if (!sameAmount(summary.retainage, retainage))
    problems.push(`Retainage: ${usd(summary.retainage)} here, ${usd(retainage)} in the contract`);
  const last = billing.invoices.at(-1);
  const waiverProblems = checkWaivers(waivers, {
    subcontractor: subcontract.subcontractor,
    request: { amount: summary.paymentDue, periodEnd: payApplication.periodEnd },
    lastPayment: last ? { amount: last.approved, periodEnd: last.to } : null,
  });
  return [...problems, ...checkCertificate(insurance, subcontract.subcontractor), ...waiverProblems];
}

function checkItems(lines: Line[]): string[] {
  const items = lines.map((line) => line.item);
  const repeated = new Set(items.filter((item, index) => items.indexOf(item) !== index));
  // raccourci: a credit holds the whole payment. To accept one, always subtract it, even when its line is held.
  const negative = lines.filter((line) => Math.min(line.thisPeriod, line.billedBefore, line.storedMaterials) < 0);
  return [
    ...[...repeated].map((item) => `Item ${item} is listed twice`),
    ...negative.map((line) => `Item ${line.item} is negative`),
  ];
}

/** A hold on an item that does not exist must not be lost: it holds the whole payment. */
function findUnknownHolds({ payApplication }: Records, { holds }: Findings): string[] {
  return holds
    .filter((hold) => !payApplication.lines.some((line) => line.item === hold.item))
    .map((hold) => `Item ${hold.item}: ${hold.reason}`);
}

function checkCertificate(insurance: InsuranceCheck | null, subcontractor: string): string[] {
  if (!insurance) return ["No insurance certificate"];
  const problems = insurance.checks
    .filter(({ status }) => status === "not_met" || status === "missing")
    .map(({ coverage, label, found }) => `${coverage}, ${label}: ${found}`);
  if (!insurance.insured && problems.length === 0) problems.push("The insurance could not be checked");
  if (!sameText(insurance.insuredName ?? "", subcontractor))
    problems.push(`The insurance certificate is for ${insurance.insuredName ?? "an unknown company"}`);
  return problems;
}

function toCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function sameAmount(a: number, b: number): boolean {
  return Math.abs(a - b) < 0.01;
}

function sum(amounts: number[]): number {
  return amounts.reduce((total, amount) => total + amount, 0);
}
