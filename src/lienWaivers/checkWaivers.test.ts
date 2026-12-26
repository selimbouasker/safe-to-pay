import { describe, expect, it } from "vitest";
import { checkWaivers } from "./checkWaivers";
import type { LienWaiver } from "./schema";

const EXPECTED = {
  subcontractor: "Harborline Electric LLC",
  request: { amount: 39_900, periodEnd: "2026-11-30" },
  lastPayment: { amount: 23_750, periodEnd: "2026-10-31" },
};

const FOR_THIS_PAYMENT: LienWaiver = {
  type: "conditional progress",
  claimant: "Harborline Electric LLC",
  amount: 39_900,
  throughDate: "2026-11-30",
  signedOn: "2026-11-30",
};
const FOR_LAST_PAYMENT: LienWaiver = {
  type: "unconditional progress",
  claimant: "Harborline Electric LLC",
  amount: 23_750,
  throughDate: "2026-10-31",
  signedOn: "2026-11-20",
};

describe("checkWaivers", () => {
  it("accepts the two correct waivers", () => {
    expect(checkWaivers([FOR_THIS_PAYMENT, FOR_LAST_PAYMENT], EXPECTED)).toEqual([]);
  });

  it("asks for the waiver of the last payment when it is missing", () => {
    expect(checkWaivers([FOR_THIS_PAYMENT], EXPECTED)).toEqual([
      "The unconditional waiver for the last payment is missing",
    ]);
  });

  it("does not ask for it on a first pay application", () => {
    expect(checkWaivers([FOR_THIS_PAYMENT], { ...EXPECTED, lastPayment: null })).toEqual([]);
  });

  it("does not accept a conditional waiver for a payment already made", () => {
    const wrongType: LienWaiver = { ...FOR_LAST_PAYMENT, type: "conditional progress" };
    expect(checkWaivers([FOR_THIS_PAYMENT, wrongType], EXPECTED)).toEqual([
      "The unconditional waiver for the last payment is missing",
    ]);
  });

  it.each([
    ["another amount", { amount: 28_500 }, "is for $28,500.00, not $39,900.00"],
    ["an earlier date", { throughDate: "2026-10-31" }, "covers the work until 2026-10-31, not 2026-11-30"],
    ["no signature", { signedOn: null }, "is not signed"],
    ["another company", { claimant: "Tall Pine Roofing LLC" }, "is from Tall Pine Roofing LLC, not Harborline Electric LLC"],
  ])("reports a waiver with %s", (_case, change, problem) => {
    expect(checkWaivers([{ ...FOR_THIS_PAYMENT, ...change }, FOR_LAST_PAYMENT], EXPECTED)).toEqual([
      `The conditional waiver for this payment ${problem}`,
    ]);
  });
});
