import { describe, expect, it } from "vitest";
import { PAY_APPLICATIONS, SUBCONTRACTS } from "@/erp/demoRecords";
import type { Check } from "@/rules/checkCertificate";
import { draftPaymentEmail } from "./draftPaymentEmail";
import { type Findings, type Records, settle } from "./settle";

const NO_FINDINGS: Findings = { changeOrderMatches: [], holds: [] };
const EXPIRED: Check = {
  id: "gl-period",
  coverage: "General Liability",
  label: "Policy dates",
  status: "not_met",
  required: "Active today",
  found: "Expired on Nov 15, 2026",
  evidence: null,
};

function recordsOf(applicationId: string, overrides: Partial<Records> = {}): Records {
  const application = PAY_APPLICATIONS.find((entry) => entry.id === applicationId)!;
  const record = SUBCONTRACTS.find((entry) => entry.subcontract.id === application.subcontractId)!;
  return { application, ...record, insurance: [], ...overrides };
}

const matching = (changeOrderId: string, item = "6"): Findings => ({
  ...NO_FINDINGS,
  changeOrderMatches: [{ item, changeOrderId }],
});

describe("settle", () => {
  it("pays the contract work and holds extra work whose change order is not signed", () => {
    const settlement = settle(recordsOf("PA-2201"), matching("CO-07"));
    expect(settlement).toMatchObject({ requested: 39_900, safeToPay: 28_500, onHold: 11_400 });
    expect(settlement.lines.map((line) => line.holdReason)).toEqual([null, "Change order CO-07 is not signed"]);
  });

  it("pays extra work covered by a signed change order", () => {
    expect(settle(recordsOf("PA-2202"), matching("CO-05", "5"))).toMatchObject({ safeToPay: 60_230, onHold: 0 });
  });

  it("holds extra work that nobody linked to a change order", () => {
    const settlement = settle(recordsOf("PA-2202"), NO_FINDINGS);
    expect(settlement.lines.at(-1)?.holdReason).toBe("No change order found for this extra work");
  });

  it("holds extra work linked to a signed change order that is too small", () => {
    expect(settle(recordsOf("PA-2201"), matching("CO-03")).onHold).toBe(11_400);
  });

  it("does not let two lines use the same change order twice", () => {
    const records = recordsOf("PA-2202");
    const extra = records.application.lines.at(-1)!;
    const lines = [...records.application.lines, { ...extra, item: "6" }];
    const findings = {
      ...NO_FINDINGS,
      changeOrderMatches: ["5", "6"].map((item) => ({ item, changeOrderId: "CO-05" })),
    };
    const settlement = settle({ ...records, application: { ...records.application, lines } }, findings);
    expect(settlement.lines.filter((line) => line.holdReason)).toHaveLength(2);
  });

  it("holds a line billed above its contract value", () => {
    const records = recordsOf("PA-2201");
    const lines = [{ item: "2", description: "Rough wiring", previouslyBilled: 40_000, thisPeriod: 60_001 }];
    const settlement = settle({ ...records, application: { ...records.application, lines } }, NO_FINDINGS);
    expect(settlement.lines[0]?.holdReason).toBe("Billed more than the contract line");
  });

  it("holds a line whose previous billing differs from our records", () => {
    const settlement = settle(recordsOf("PA-2201", { priorBillings: [] }), matching("CO-07"));
    expect(settlement.lines[0]?.holdReason).toBe("Previous billing is $40,000 here, $0 in our records");
  });

  it("holds everything when the insurance does not meet the contract", () => {
    expect(settle(recordsOf("PA-2203", { insurance: [EXPIRED] }), NO_FINDINGS)).toMatchObject({
      safeToPay: 0,
      onHold: 34_200,
    });
  });

  it("lets the agent hold a line, with its reason", () => {
    const findings = { ...NO_FINDINGS, holds: [{ item: "2", reason: "Disputed on site" }] };
    expect(settle(recordsOf("PA-2201"), findings).safeToPay).toBe(0);
  });
});

describe("draftPaymentEmail", () => {
  const draft = (records: Records, findings: Findings) =>
    draftPaymentEmail(records.application, records.subcontract, settle(records, findings));

  it("lists the held lines and the amounts", () => {
    const email = draft(recordsOf("PA-2201"), matching("CO-07"));
    expect(email?.subject).toBe("Pay application 3, Harborline Electric LLC: $11,400 on hold");
    expect(email?.body).toContain("$28,500 is ready for approval");
    expect(email?.body).toContain("- Extra outlets, second floor, $12,000: Change order CO-07 is not signed.");
  });

  it("asks for a new certificate when the insurance is the problem", () => {
    const email = draft(recordsOf("PA-2203", { insurance: [EXPIRED] }), NO_FINDINGS);
    expect(email?.body).toContain("- General Liability, Policy dates: Expired on Nov 15, 2026.");
  });

  it("writes nothing when everything can be paid", () => {
    expect(draft(recordsOf("PA-2202"), matching("CO-05", "5"))).toBeNull();
  });
});
