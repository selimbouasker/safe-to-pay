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
  isExtraWork: boolean;
  /** Null when the line is safe to pay. */
  holdReason: string | null;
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
};

type Line = ReadPayApplication["lines"][number];

/** Calculates the proposed verdict. Same records and findings, same answer: no AI here. */
export function settle(records: Records, findings: Findings): Settlement {
  const lines = records.payApplication.lines
    .filter((line) => line.thisPeriod !== 0 || line.storedMaterials !== 0)
    .map((line) => settleLine(line, records, findings));
  const problems = findProblems(records);
  const payable = problems.length > 0 ? [] : lines.filter((line) => !line.holdReason);

  const requested = records.payApplication.summary.paymentDue;
  const safeToPay = afterRetainage(sum(payable.map((line) => line.amount)), records.subcontract.retainageRate);
  const onHold = toCents(requested - safeToPay);
  const verdict = safeToPay <= 0 ? "Hold" : onHold === 0 ? "Approve" : "Approve in part";
  return { verdict, requested, safeToPay, onHold, lines, problems };
}

function settleLine(line: Line, records: Records, findings: Findings): SettledLine {
  const contractLine = records.subcontract.lines.find(
    (entry) => entry.item === line.item && sameText(entry.description, line.description),
  );
  const { source, problem } = contractLine
    ? { source: records.subcontract.source, problem: checkContractLine(line, contractLine.value, records) }
    : checkExtraWork(line, records, findings);
  // raccourci: stored materials are always held. To pay them, compare with the materials of the last invoice.
  const stored = line.storedMaterials !== 0 ? "Stored materials must be checked by hand" : null;
  const agentHold = findings.holds.find((hold) => hold.item === line.item)?.reason;
  return {
    item: line.item,
    description: line.description,
    amount: line.thisPeriod,
    isExtraWork: !contractLine,
    holdReason: problem ?? stored ?? agentHold ?? null,
    source,
  };
}

function checkContractLine(line: Line, price: number, { billing }: Records): string | null {
  const billed = billing.lines.find((entry) => entry.changeOrderId === null && entry.item === line.item);
  return checkPrevious(line, billed?.billedToDate ?? 0) ?? checkPrice(line.billedBefore + line.thisPeriod, price);
}

/** Work outside the contract must be covered by a signed change order. */
function checkExtraWork(line: Line, records: Records, findings: Findings): { source: string | null; problem: string | null } {
  const matches = findings.changeOrderMatches;
  const number = matches.find((match) => match.item === line.item)?.changeOrderNumber;
  const order = records.changeOrders.find((entry) => entry.number === number);
  if (!order) return { source: null, problem: "No change order found for this extra work" };
  if (!order.signed) return { source: order.source, problem: `Change order ${order.number} is not signed` };

  // Two lines can point to the same change order: together, they must fit in it.
  const items = matches.filter((match) => match.changeOrderNumber === number).map((match) => match.item);
  const sameOrder = records.payApplication.lines.filter((entry) => items.includes(entry.item));
  const billed = records.billing.lines.find((entry) => entry.changeOrderId === order.id);
  return {
    source: order.source,
    problem:
      checkPrevious(line, billed?.billedToDate ?? 0) ??
      checkPrice(sum(sameOrder.map((entry) => entry.billedBefore + entry.thisPeriod)), order.amount),
  };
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
  const problems = [...payApplication.mathProblems];
  if (!sameText(payApplication.subcontractor, subcontract.subcontractor))
    problems.push(`The contract is with ${subcontract.subcontractor}, not ${payApplication.subcontractor}`);
  if (!subcontract.signed) problems.push("The contract is not signed");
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

function afterRetainage(amount: number, rate: number): number {
  return toCents(amount * (1 - rate));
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
