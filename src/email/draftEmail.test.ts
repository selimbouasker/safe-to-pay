import { expect, it } from "vitest";
import type { Settlement } from "@/review/settle";
import { draftEmail } from "./draftEmail";

const line = { item: "2", safeAmount: 0, isExtraWork: true, claimedPercent: 100, warning: null, source: null };
const IN_PART: Settlement = {
  verdict: "Approve in part",
  requested: 39_900,
  safeToPay: 28_500,
  onHold: 11_400,
  isFinal: true,
  problems: [],
  lines: [{ ...line, description: "Extra outlets", amount: 12_000, holdReason: "Change order CO-07 is not signed" }],
};
const APPLICATION = { number: 3, subcontractor: "Harborline Electric LLC", project: "Alder Street" };

it("lists what is held, and asks for new documents for the lower amount", () => {
  const email = draftEmail(APPLICATION, IN_PART);
  expect(email?.subject).toBe("Pay application 3, Harborline Electric LLC: $11,400 on hold");
  expect(email?.body).toContain("- Extra outlets, $12,000 billed: Change order CO-07 is not signed.");
  expect(email?.body).toContain("a revised pay application and a new conditional waiver, both for $28,500");
});

it("lists the problems that hold the whole payment, and asks for no new amount", () => {
  const problems = ["General Liability, Policy dates: Expired on Nov 15, 2026"];
  const email = draftEmail(APPLICATION, { ...IN_PART, verdict: "Hold", safeToPay: 0, onHold: 39_900, problems });
  expect(email?.body).toContain("- General Liability, Policy dates: Expired on Nov 15, 2026.");
  expect(email?.body).not.toContain("both for");
});

it("writes nothing when everything is paid", () => {
  expect(draftEmail(APPLICATION, { ...IN_PART, verdict: "Approve", onHold: 0, lines: [] })).toBeNull();
});
