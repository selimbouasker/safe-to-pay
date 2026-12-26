import type { PayApplication } from "./schema";

/** Redoes the math of a pay application. Each problem is a mistake by the sub, or a page that was read wrong. */
export function checkTotals({ lines, summary }: PayApplication): string[] {
  const contractLines = lines.filter((line) => !line.isChangeOrder);
  const changeOrderLines = lines.filter((line) => line.isChangeOrder);
  const checks: [name: string, printed: number, calculated: number][] = [
    ["Original contract sum", summary.originalContractSum, sum(contractLines.map((line) => line.scheduledValue))],
    ["Change orders", summary.changeOrders, sum(changeOrderLines.map((line) => line.scheduledValue))],
    ["Contract sum to date", summary.contractSumToDate, summary.originalContractSum + summary.changeOrders],
    [
      "Completed to date",
      summary.completedToDate,
      sum(lines.map((line) => line.billedBefore + line.thisPeriod + line.storedMaterials)),
    ],
    ["Earned less retainage", summary.earnedLessRetainage, summary.completedToDate - summary.retainage],
    ["Payment due", summary.paymentDue, summary.earnedLessRetainage - summary.previousPayments],
  ];
  return checks
    .filter(([, printed, calculated]) => Math.abs(printed - calculated) >= 0.01)
    .map(([name, printed, calculated]) => `${name}: the document says ${usd(printed)}, the math gives ${usd(calculated)}`);
}

function sum(amounts: number[]): number {
  return amounts.reduce((total, amount) => total + amount, 0);
}

function usd(amount: number): string {
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
}
