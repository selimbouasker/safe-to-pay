import type { BilledLine, ChangeOrder, PayApplication, PriorBilling, Subcontract } from "@/erp/erp";
import type { Check } from "@/rules/checkCertificate";
import { formatAmount, formatDate } from "@/rules/format";

/** The agent's opinion. It can link extra work to a change order, or hold a line. It cannot release money. */
export type Findings = {
  changeOrderMatches: { item: string; changeOrderId: string }[];
  holds: { item: string; reason: string }[];
};

export type Records = {
  application: PayApplication;
  subcontract: Subcontract;
  priorBillings: PriorBilling[];
  changeOrders: ChangeOrder[];
  insurance: Check[];
};

export type SettledLine = {
  item: string;
  description: string;
  amount: number;
  /** Why the line is held. Null when it is safe to pay. */
  holdReason: string | null;
  /** What the amount is based on. */
  basis: string;
};

/** Totals are after retainage: what would really be paid. */
export type Settlement = {
  lines: SettledLine[];
  insuranceProblems: Check[];
  requested: number;
  safeToPay: number;
  onHold: number;
};

/** Decides how much can be paid. Same records and findings, same answer: no AI here. */
export function settle(records: Records, findings: Findings): Settlement {
  const insuranceProblems = records.insurance.filter(
    (check) => check.status === "not_met" || check.status === "missing",
  );
  const lines = records.application.lines
    .filter((line) => line.thisPeriod !== 0)
    .map((line) => settleLine(line, records, findings, insuranceProblems.length > 0));

  const { retainageRate } = records.subcontract;
  const requested = afterRetainage(lines, retainageRate);
  const safeToPay = afterRetainage(lines.filter((line) => !line.holdReason), retainageRate);
  return { lines, insuranceProblems, requested, safeToPay, onHold: requested - safeToPay };
}

export function afterRetainage(lines: { amount: number }[], retainageRate: number): number {
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  return Math.round(total * (1 - retainageRate));
}

function settleLine(line: BilledLine, records: Records, findings: Findings, isUninsured: boolean): SettledLine {
  const { basis, problem } = checkSource(line, records, findings);
  const agentHold = findings.holds.find((hold) => hold.item === line.item);
  return {
    item: line.item,
    description: line.description,
    amount: line.thisPeriod,
    basis,
    holdReason:
      problem ??
      checkHistory(line, records.priorBillings) ??
      agentHold?.reason ??
      (isUninsured ? "Insurance does not meet the contract" : null),
  };
}

type SourceCheck = { basis: string; problem: string | null };

/** A billed line must come from the contract or from a signed change order. */
function checkSource(line: BilledLine, records: Records, findings: Findings): SourceCheck {
  const billedToDate = line.previouslyBilled + line.thisPeriod;
  const scheduled = records.subcontract.schedule.find((entry) => entry.item === line.item);
  if (scheduled) {
    const percent = Math.round((billedToDate / scheduled.value) * 100);
    return {
      basis: `Contract line of ${formatAmount(scheduled.value)}, ${percent}% billed to date`,
      problem: billedToDate > scheduled.value ? "Billed more than the contract line" : null,
    };
  }

  const match = findings.changeOrderMatches.find((entry) => entry.item === line.item);
  const changeOrder = records.changeOrders.find((order) => order.id === match?.changeOrderId);
  if (!changeOrder) return { basis: "Not in the contract", problem: "No change order found for this extra work" };
  if (!changeOrder.signedOn) {
    return { basis: describe(changeOrder), problem: `Change order ${changeOrder.id} is not signed` };
  }
  return {
    basis: `${describe(changeOrder)}, signed on ${formatDate(changeOrder.signedOn)}`,
    problem:
      billedAgainst(changeOrder, records.application, findings) > changeOrder.amount
        ? `Billed more than change order ${changeOrder.id} (${formatAmount(changeOrder.amount)})`
        : null,
  };
}

/** Two lines can point to the same change order: together, they must fit in it. */
function billedAgainst(changeOrder: ChangeOrder, application: PayApplication, findings: Findings): number {
  const items = findings.changeOrderMatches
    .filter((match) => match.changeOrderId === changeOrder.id)
    .map((match) => match.item);
  return application.lines
    .filter((line) => items.includes(line.item))
    .reduce((sum, line) => sum + line.previouslyBilled + line.thisPeriod, 0);
}

/** The amount billed before must be the one in our books. */
function checkHistory(line: BilledLine, priorBillings: PriorBilling[]): string | null {
  const inOurBooks = priorBillings
    .filter((billing) => billing.item === line.item)
    .reduce((sum, billing) => sum + billing.amount, 0);
  if (inOurBooks === line.previouslyBilled) return null;
  return `Previous billing is ${formatAmount(line.previouslyBilled)} here, ${formatAmount(inOurBooks)} in our records`;
}

function describe(changeOrder: ChangeOrder): string {
  return `${changeOrder.id}: ${changeOrder.description}`;
}
