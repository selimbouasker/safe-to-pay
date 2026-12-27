import { describe, expect, it } from "vitest";
import type { Findings, Records } from "./settle";
import { NO_ANSWERS, settle } from "./settle";

const contractLine = { isChangeOrder: false, storedMaterials: 0 };

/** Harborline: $30,000 of rough wiring from the contract, and $12,000 of extra outlets. */
const RECORDS: Records = {
  payApplication: {
    subcontractor: "Harborline Electric LLC",
    contractNumber: "SC-101",
    number: 3,
    periodStart: "2026-11-01",
    periodEnd: "2026-11-30",
    lines: [
      { ...contractLine, item: "1", description: "Rough wiring", scheduledValue: 100_000, billedBefore: 60_000, thisPeriod: 30_000 },
      { ...contractLine, item: "2", description: "Extra outlets", isChangeOrder: true, scheduledValue: 12_000, billedBefore: 0, thisPeriod: 12_000 },
    ],
    summary: {
      originalContractSum: 100_000,
      changeOrders: 12_000,
      contractSumToDate: 112_000,
      completedToDate: 102_000,
      retainage: 5_100,
      earnedLessRetainage: 96_900,
      previousPayments: 57_000,
      paymentDue: 39_900,
    },
    signedOn: "2026-11-30",
    note: null,
    mathProblems: [],
    file: "harborline-november.pdf",
  },
  subcontract: {
    number: "SC-101",
    trade: "Electrical",
    subcontractor: "Harborline Electric LLC",
    project: "Alder Street Medical Offices, Building B",
    signed: true,
    total: 100_000,
    retainageRate: 0.05,
    lines: [{ item: "1", description: "Rough wiring", value: 100_000 }],
    source: "https://procore.test/contract",
  },
  billing: {
    approvedToDate: 57_000,
    retainedToDate: 3_000,
    lines: [{ item: "1", description: "Rough wiring", billedToDate: 60_000, changeOrderId: null }],
    invoices: [{ number: "SC-101-02", from: "2026-10-01", to: "2026-10-31", approved: 23_750, source: "https://procore.test/invoice" }],
  },
  changeOrders: [
    { id: 7, number: "CO-07", title: "20 duplex receptacles", amount: 12_000, signed: false, signedOn: null, refusedAs: null, notes: "", source: "https://procore.test/co-07" },
    { id: 9, number: "CO-09", title: "20 duplex receptacles", amount: 12_000, signed: true, signedOn: "2026-11-10", refusedAs: null, notes: "", source: "https://procore.test/co-09" },
  ],
  insurance: { insuredName: "Harborline Electric LLC", insured: true, checks: [], file: "SC-101.pdf" },
  waivers: [
    { type: "conditional progress", claimant: "Harborline Electric LLC", amount: 39_900, throughDate: "2026-11-30", signedOn: "2026-11-30", file: "c.pdf" },
    { type: "unconditional progress", claimant: "Harborline Electric LLC", amount: 23_750, throughDate: "2026-10-31", signedOn: "2026-11-20", file: "u.pdf" },
  ],
};

const linkedTo = (changeOrderNumber: string, item = "2"): Findings => ({
  changeOrderMatches: [{ item, changeOrderNumber, reason: "Same work" }],
  holds: [],
});
const withApplication = (change: Partial<Records["payApplication"]>): Records => ({
  ...RECORDS,
  payApplication: { ...RECORDS.payApplication, ...change },
});
const [WIRING, OUTLETS] = RECORDS.payApplication.lines as [
  Records["payApplication"]["lines"][number],
  Records["payApplication"]["lines"][number],
];

describe("settle, line by line", () => {
  it("pays the contract work and holds extra work whose change order is not signed", () => {
    const result = settle(RECORDS, linkedTo("CO-07"));
    expect(result).toMatchObject({ verdict: "Approve in part", requested: 39_900, safeToPay: 28_500, onHold: 11_400 });
    expect(result.lines.map((line) => line.holdReason)).toEqual([null, "Change order CO-07 is not signed"]);
    expect(result.lines[1]?.source).toBe("https://procore.test/co-07");
  });

  it("pays extra work covered by a signed change order", () => {
    expect(settle(RECORDS, linkedTo("CO-09"))).toMatchObject({ verdict: "Approve", safeToPay: 39_900, onHold: 0 });
  });

  it("holds extra work that the agent did not link to a change order", () => {
    const result = settle(RECORDS, { changeOrderMatches: [], holds: [] });
    expect(result.lines[1]?.holdReason).toBe("No change order found for this extra work");
  });

  it("does not let two lines use the same change order twice", () => {
    const records = withApplication({ lines: [WIRING, OUTLETS, { ...OUTLETS, item: "3" }] });
    const findings = {
      holds: [],
      changeOrderMatches: ["2", "3"].map((item) => ({ item, changeOrderNumber: "CO-09", reason: "Same work" })),
    };
    expect(settle(records, findings).lines.filter((line) => line.holdReason)).toHaveLength(2);
  });

  it("holds a line billed above its contract price", () => {
    const records = withApplication({ lines: [{ ...WIRING, thisPeriod: 40_001 }] });
    expect(settle(records, linkedTo("CO-07")).lines[0]?.holdReason).toMatch(/^Billed \$100,001/);
  });

  it("uses the price of the contract, not the one written by the sub", () => {
    const records = withApplication({ lines: [{ ...WIRING, scheduledValue: 200_000, thisPeriod: 40_001 }] });
    expect(settle(records, linkedTo("CO-07")).lines[0]?.holdReason).toMatch(/^Billed \$100,001/);
  });

  it("holds a line whose previous billing differs from Procore", () => {
    const records = withApplication({ lines: [{ ...WIRING, billedBefore: 50_000 }] });
    expect(settle(records, linkedTo("CO-07")).lines[0]?.holdReason).toBe(
      "Previous billing is $50,000 here, $60,000 in Procore",
    );
  });

  it("treats other work under a contract number as extra work", () => {
    const records = withApplication({ lines: [{ ...WIRING, description: "Extra outlets" }] });
    expect(settle(records, linkedTo("CO-07")).lines[0]?.holdReason).toBe("No change order found for this extra work");
  });

  it("counts everything already billed on a change order", () => {
    const row = { item: "6", description: "Extra outlets", billedToDate: 6_000, changeOrderId: 9 };
    const billing = { ...RECORDS.billing, lines: [...RECORDS.billing.lines, row, { ...row, item: "7" }] };
    expect(settle({ ...RECORDS, billing }, linkedTo("CO-09")).lines[1]?.holdReason).toBe(
      "Previous billing is $0 here, $12,000 in Procore",
    );
  });

  it("holds extra work linked to a change order with another price", () => {
    const records = withApplication({ lines: [WIRING, { ...OUTLETS, scheduledValue: 9_000, thisPeriod: 9_000 }] });
    expect(settle(records, linkedTo("CO-09")).lines[1]?.holdReason).toBe(
      "The price is $9,000 here, $12,000 on change order CO-09",
    );
  });

  it("lets the agent hold a line, never release one", () => {
    const hold = { ...linkedTo("CO-09"), holds: [{ item: "1", reason: "Disputed in the note" }] };
    expect(settle(RECORDS, hold).lines[0]?.holdReason).toBe("Disputed in the note");
  });
});

describe("settle, problems that hold the whole payment", () => {
  const HOLD = { verdict: "Hold", safeToPay: 0, onHold: 39_900 };

  it("holds everything when the sub is not insured, and says why", () => {
    const expired = { coverage: "General Liability", label: "Policy dates", status: "not_met" as const, required: "Active today", found: "Expired on Nov 15, 2026" };
    const result = settle({ ...RECORDS, insurance: { ...RECORDS.insurance!, insured: false, checks: [expired] } }, linkedTo("CO-09"));
    expect(result).toMatchObject(HOLD);
    expect(result.problems).toEqual(["General Liability, Policy dates: Expired on Nov 15, 2026"]);
  });

  it.each<[string, Records, RegExp]>([
    ["there is no certificate", { ...RECORDS, insurance: null }, /No insurance certificate/],
    ["the certificate is for another company", { ...RECORDS, insurance: { ...RECORDS.insurance!, insuredName: "Tall Pine Roofing LLC" } }, /certificate is for Tall Pine/],
    ["a waiver is missing", { ...RECORDS, waivers: RECORDS.waivers.slice(0, 1) }, /unconditional waiver .* missing/],
    ["the contract is not signed", { ...RECORDS, subcontract: { ...RECORDS.subcontract, signed: false } }, /contract is not signed/],
    ["the pay application is not signed", withApplication({ signedOn: null }), /pay application is not signed/],
    ["the math is wrong", withApplication({ mathProblems: ["Payment due: wrong"] }), /Payment due: wrong/],
    ["another company sends it", withApplication({ subcontractor: "Tall Pine Roofing LLC" }), /contract is with Harborline/],
    ["the previous payments are wrong", { ...RECORDS, billing: { ...RECORDS.billing, approvedToDate: 60_000 } }, /Previous payments/],
    ["the retainage is too low", withApplication({ summary: { ...RECORDS.payApplication.summary, retainage: 0 } }), /Retainage/],
    ["an item is listed twice", withApplication({ lines: [WIRING, WIRING, OUTLETS] }), /Item 1 is listed twice/],
    ["a line is negative", withApplication({ lines: [WIRING, { ...OUTLETS, thisPeriod: -5_000 }] }), /Item 2 is negative/],
    ["the lines are worth more than the request", withApplication({ lines: [{ ...WIRING, billedBefore: 60_000, thisPeriod: 40_000 }, OUTLETS] }), /more than the payment requested/],
    ["the contract price is wrong", withApplication({ summary: { ...RECORDS.payApplication.summary, originalContractSum: 150_000 } }), /Contract price/],
  ])("holds everything when %s", (_case, records, problem) => {
    const result = settle(records, linkedTo("CO-09"));
    expect(result).toMatchObject(HOLD);
    expect(result.problems.join("\n")).toMatch(problem);
  });

  it("holds everything when the agent holds an item that does not exist", () => {
    const result = settle(RECORDS, { ...linkedTo("CO-09"), holds: [{ item: "12", reason: "Disputed" }] });
    expect(result).toMatchObject(HOLD);
    expect(result.problems).toEqual(["Item 12: Disputed"]);
  });
});

describe("settle, with the answers of the PM", () => {
  const pm = (percent: number, extraWorkApproved: boolean | null) => ({ progress: { "1": percent }, extraWorkApproved });

  it("stays proposed until the PM has answered everything", () => {
    const isFinal = (answers = NO_ANSWERS) => settle(RECORDS, linkedTo("CO-07"), answers).isFinal;
    expect([isFinal(), isFinal(pm(90, null)), isFinal({ progress: {}, extraWorkApproved: true })]).toEqual([false, false, false]);
    expect(isFinal(pm(90, true))).toBe(true);
  });

  it("pays only the part of the work that the PM sees", () => {
    const result = settle(RECORDS, linkedTo("CO-09"), pm(80, true));
    expect(result).toMatchObject({ verdict: "Approve in part", safeToPay: 30_400, onHold: 9_500 });
    expect(result.lines[0]).toMatchObject({ safeAmount: 20_000, holdReason: "The project manager sees 80% done" });
  });

  it.each([
    [50, 0],
    [100, 30_000],
  ])("at %i%% done, pays $%i: never below zero, never more than billed", (percent, safeAmount) => {
    expect(settle(RECORDS, linkedTo("CO-09"), pm(percent, true)).lines[0]?.safeAmount).toBe(safeAmount);
  });

  it("pays unsigned extra work that the PM approves, and keeps the warning", () => {
    const result = settle(RECORDS, linkedTo("CO-07"), pm(90, true));
    expect(result).toMatchObject({ verdict: "Approve", safeToPay: 39_900 });
    expect(result.lines[1]).toMatchObject({ holdReason: null, warning: "Change order CO-07 is not signed" });
  });

  it("never pays on a change order that was refused, even if the PM approves", () => {
    const changeOrders = RECORDS.changeOrders.map((order) => ({ ...order, refusedAs: "rejected" }));
    const result = settle({ ...RECORDS, changeOrders }, linkedTo("CO-07"), pm(90, true));
    expect(result).toMatchObject({ verdict: "Approve in part", safeToPay: 28_500 });
    expect(result.lines[1]?.holdReason).toBe('Change order CO-07 is marked "rejected" in Procore');
  });

  it("holds signed extra work that the PM refuses", () => {
    expect(settle(RECORDS, linkedTo("CO-09"), pm(90, false)).lines[1]?.holdReason).toBe(
      "The project manager did not approve the extra work",
    );
  });

  it("does not pay extra work without a change order, even if the PM approves", () => {
    const result = settle(RECORDS, { changeOrderMatches: [], holds: [] }, pm(90, true));
    expect(result.lines[1]?.holdReason).toBe("No change order found for this extra work");
  });

  it("does not release a payment held by the insurance", () => {
    const records = { ...RECORDS, insurance: null };
    expect(settle(records, linkedTo("CO-09"), pm(90, true))).toMatchObject({ verdict: "Hold", safeToPay: 0, isFinal: true });
  });
});
