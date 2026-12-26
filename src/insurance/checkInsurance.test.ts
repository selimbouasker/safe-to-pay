import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkInsurance } from "./checkInsurance";

const check = (label: string, status: string, found: string) => ({
  id: label,
  coverage: "General Liability",
  label,
  status,
  required: "Active today",
  found,
  evidence: null,
});

const answer = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));

describe("checkInsurance", () => {
  beforeEach(() => {
    vi.stubEnv("COICHECK_URL", "http://coicheck.test");
    vi.stubEnv("COICHECK_API_KEY", "test-key");
  });
  afterEach(() => vi.unstubAllGlobals());

  it("is insured when every requirement is met, even if one expires soon", async () => {
    answer(200, {
      insuredName: "Harborline Electric LLC",
      checks: [check("Each occurrence", "met", "$1,000,000"), check("Policy dates", "expiring", "Expires on Dec 20, 2026")],
    });
    expect(await checkInsurance("SC-101")).toMatchObject({ insuredName: "Harborline Electric LLC", insured: true });
  });

  it.each(["not_met", "missing"])("is not insured when a requirement is %s", async (status) => {
    answer(200, { insuredName: "Blue Heron Plumbing Inc.", checks: [check("Policy dates", status, "Not found")] });
    expect(await checkInsurance("SC-103")).toMatchObject({ insured: false });
  });

  it("is not insured when coicheck returns no check at all", async () => {
    answer(200, { insuredName: null, checks: [] });
    expect(await checkInsurance("SC-103")).toMatchObject({ insured: false });
  });

  it("fails when coicheck does not answer, instead of guessing", async () => {
    answer(502, { error: "unavailable" });
    await expect(checkInsurance("SC-101")).rejects.toThrow("coicheck answered 502");
  });

  it("returns null when there is no certificate for the contract", async () => {
    expect(await checkInsurance("SC-999")).toBeNull();
  });
});
