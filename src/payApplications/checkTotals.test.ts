import { describe, expect, it } from "vitest";
import { checkTotals } from "./checkTotals";
import type { PayApplication } from "./schema";

const line = { item: "1", description: "Rough wiring", isChangeOrder: false, storedMaterials: 0 };

const CORRECT: PayApplication = {
  subcontractor: "Harborline Electric LLC",
  contractNumber: "SC-101",
  number: 3,
  periodStart: "2026-11-01",
  periodEnd: "2026-11-30",
  lines: [
    { ...line, scheduledValue: 100_000, billedBefore: 40_000, thisPeriod: 30_000 },
    { ...line, item: "2", isChangeOrder: true, scheduledValue: 12_000, billedBefore: 0, thisPeriod: 12_000 },
  ],
  summary: {
    originalContractSum: 100_000,
    changeOrders: 12_000,
    contractSumToDate: 112_000,
    completedToDate: 82_000,
    retainage: 4_100,
    earnedLessRetainage: 77_900,
    previousPayments: 38_000,
    paymentDue: 39_900,
  },
  signedOn: "2026-11-30",
  note: null,
};

const withSummary = (change: Partial<PayApplication["summary"]>): PayApplication => ({
  ...CORRECT,
  summary: { ...CORRECT.summary, ...change },
});

describe("checkTotals", () => {
  it("finds nothing when the math is right", () => {
    expect(checkTotals(CORRECT)).toEqual([]);
  });

  it("reports a payment that does not follow from the lines above it", () => {
    expect(checkTotals(withSummary({ paymentDue: 41_900 }))).toEqual([
      "Payment due: the document says $41,900.00, the math gives $39,900.00",
    ]);
  });

  it("reports completed work that does not match the detail", () => {
    expect(checkTotals(withSummary({ completedToDate: 90_000 }))[0]).toMatch(/^Completed to date: .*\$82,000\.00$/);
  });

  it("counts stored materials as completed", () => {
    const lines = CORRECT.lines.map((l, i) => (i === 0 ? { ...l, thisPeriod: 25_000, storedMaterials: 5_000 } : l));
    expect(checkTotals({ ...CORRECT, lines })).toEqual([]);
  });

  it("does not trip on cents", () => {
    const lines = CORRECT.lines.map((l, i) => (i === 0 ? { ...l, billedBefore: 40_000.1, thisPeriod: 29_999.9 } : l));
    expect(checkTotals({ ...CORRECT, lines })).toEqual([]);
  });
});
