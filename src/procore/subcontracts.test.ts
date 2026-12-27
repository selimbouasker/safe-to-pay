import { beforeEach, describe, expect, it, vi } from "vitest";
import { readProcore } from "./client";
import { findSubcontract } from "./subcontracts";

vi.mock("./client", () => ({ readProcore: vi.fn(), setting: (name: string) => name }));

/** What Procore sends, reduced to the fields we read. Amounts arrive as text. */
const HARBORLINE = {
  id: 1,
  number: "SC-101",
  title: "Electrical",
  executed: true,
  vendor: { company: "Harborline Electric LLC" },
  project: { name: "1234 - Alder Street Medical Offices, Building B" },
  retainage_percent: "5.0",
  grand_total: "120000.0",
  line_items: [
    { position: 2, description: "Rough wiring", amount: "100000.0" },
    { position: 1, description: "Permits and mobilization", amount: "20000.0" },
  ],
};

describe("findSubcontract", () => {
  beforeEach(() => {
    vi.mocked(readProcore).mockImplementation(async (path) =>
      path.includes("/work_order_contracts/1?") ? HARBORLINE : [{ id: 1, number: "SC-101" }],
    );
  });

  it("returns the agreed price of each part, in the order of the contract", async () => {
    expect(await findSubcontract("SC-101")).toMatchObject({
      number: "SC-101",
      subcontractor: "Harborline Electric LLC",
      project: "Alder Street Medical Offices, Building B",
      signed: true,
      total: 120_000,
      retainageRate: 0.05,
      lines: [
        { item: "1", description: "Permits and mobilization", value: 20_000 },
        { item: "2", description: "Rough wiring", value: 100_000 },
      ],
    });
  });

  it("gives a link to the contract", async () => {
    expect((await findSubcontract("SC-101"))?.source).toMatch(/^https:\/\/sandbox\.procore\.com\/.*\/commitments\/work_order_contracts\/1$/);
  });

  it("returns null when the contract does not exist", async () => {
    expect(await findSubcontract("SC-999")).toBeNull();
  });

  it("refuses an answer with a missing price instead of guessing", async () => {
    const broken = { ...HARBORLINE, line_items: [{ position: 1, description: "Rough wiring", amount: null }] };
    vi.mocked(readProcore).mockImplementation(async (path) =>
      path.includes("/work_order_contracts/1?") ? broken : [{ id: 1, number: "SC-101" }],
    );
    await expect(findSubcontract("SC-101")).rejects.toThrow();
  });
});
