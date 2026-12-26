import { beforeEach, describe, expect, it, vi } from "vitest";
import { findBillingHistory } from "./billing";
import { readProcore } from "./client";

vi.mock("./client", () => ({ readProcore: vi.fn(), setting: (name: string) => name }));

/** What Procore sends, reduced to the fields we read. Amounts arrive as text. */
const invoice = (number: number, status: string, due: string, retained: string, contract = 1) => ({
  id: number * 10,
  number,
  invoice_number: `SC-101-0${number}`,
  status,
  commitment_id: contract,
  requisition_start: `2026-0${number + 7}-01`,
  requisition_end: `2026-0${number + 7}-28`,
  summary: { current_payment_due: due, total_retainage: retained },
});
const line = (position: number, description: string, scheduled: string, billed: string) => ({
  position,
  description_of_work: description,
  scheduled_value: scheduled,
  total_completed_and_stored_to_date: billed,
});

const ANSWERS: Record<string, unknown> = {
  "/work_order_contracts?": [{ id: 1, number: "SC-101" }, { id: 2, number: "SC-104" }],
  "/requisitions?": [
    invoice(2, "approved", "23750.00", "3000.00"),
    invoice(1, "approved_as_noted", "33250.00", "1750.00"),
    invoice(3, "draft", "9999.00", "9999.00"),
    invoice(4, "approved", "8888.00", "8888.00", 7),
  ],
  "/requisitions/20/contract_detail_items?": [
    line(2, "Rough wiring", "100000.00", "40000.00"),
    line(1, "Permits and mobilization", "20000.00", "20000.00"),
  ],
  "/requisitions/20/change_order_items?": [
    { ...line(6, "Relocate lighting panel", "8500.00", "0.00"), change_order_package_id: 11 },
  ],
};

describe("findBillingHistory", () => {
  beforeEach(() => {
    vi.mocked(readProcore).mockImplementation(async (path) => {
      const key = Object.keys(ANSWERS).find((part) => path.includes(part));
      if (!key) throw new Error(`Unexpected call: ${path}`);
      return ANSWERS[key];
    });
  });

  it("lists the approved invoices of this contract only, oldest first", async () => {
    const history = await findBillingHistory("SC-101");
    expect(history?.invoices.map(({ number, approved }) => [number, approved])).toEqual([
      ["SC-101-01", 33_250],
      ["SC-101-02", 23_750],
    ]);
  });

  it("adds up what was approved and what is retained", async () => {
    expect(await findBillingHistory("SC-101")).toMatchObject({ approvedToDate: 57_000, retainedToDate: 3_000 });
  });

  it("gives the amount billed so far for each part, extra work included", async () => {
    expect((await findBillingHistory("SC-101"))?.lines).toEqual([
      { item: "1", description: "Permits and mobilization", billedToDate: 20_000, changeOrderId: null },
      { item: "2", description: "Rough wiring", billedToDate: 40_000, changeOrderId: null },
      { item: "6", description: "Relocate lighting panel", billedToDate: 0, changeOrderId: 11 },
    ]);
  });

  it("returns an empty history when nothing was billed yet", async () => {
    expect(await findBillingHistory("SC-104")).toMatchObject({ approvedToDate: 0, invoices: [], lines: [] });
  });

  it("returns null when the contract does not exist", async () => {
    expect(await findBillingHistory("SC-999")).toBeNull();
  });
});
