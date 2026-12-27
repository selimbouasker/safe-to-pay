import { beforeEach, describe, expect, it, vi } from "vitest";
import { findChangeOrders } from "./changeOrders";
import { readProcore } from "./client";

vi.mock("./client", () => ({ readProcore: vi.fn(), setting: (name: string) => name }));

/** What Procore sends, reduced to the fields we read. */
const SIGNED = {
  id: 11,
  number: "CO-03",
  title: "CO-03: Relocate lighting panel",
  description: "Oct 12: signed by both parties.",
  status: "approved",
  executed: true,
  grand_total: "8500.0",
  signed_change_order_received_date: "2026-10-12",
};
const UNSIGNED = {
  id: 12,
  number: "CO-07",
  title: "CO-07: 20 additional duplex receptacles",
  description: "Nov 10: go ahead with the outlets, paperwork to follow.",
  status: "pending",
  executed: false,
  grand_total: "12000.0",
};

function procoreHas(...orders: { id: number }[]) {
  vi.mocked(readProcore).mockImplementation(async (path) => {
    if (path.includes("/work_order_contracts?")) return [{ id: 1, number: "SC-101" }];
    if (path.includes("/change_order_packages?")) return orders.map(({ id }) => ({ id, singleton_potential_change_order_id: id * 10 }));
    return orders.find(({ id }) => path.includes(`/change_order_packages/${id}?`));
  });
}

describe("findChangeOrders", () => {
  beforeEach(() => procoreHas(UNSIGNED, SIGNED));

  it("returns every change order with its price, signed or not", async () => {
    expect(await findChangeOrders("SC-101")).toMatchObject([
      { number: "CO-03", amount: 8_500, signed: true, signedOn: "2026-10-12" },
      { number: "CO-07", amount: 12_000, signed: false, signedOn: null },
    ]);
  });

  it("keeps the notes, where a go-ahead without a signature can be read", async () => {
    const orders = await findChangeOrders("SC-101");
    expect(orders?.[1]?.notes).toContain("paperwork to follow");
  });

  it.each([
    ["approved but not executed", { ...SIGNED, executed: false }],
    ["executed but still pending", { ...SIGNED, status: "pending" }],
  ])("does not count a change order as signed when it is %s", async (_case, order) => {
    procoreHas(order);
    expect(await findChangeOrders("SC-101")).toMatchObject([{ signed: false }]);
  });

  it.each([
    ["pending", null],
    ["draft", null],
    ["approved", null],
    ["rejected", "rejected"],
    ["void", "void"],
    ["pending_not_proceeding", "pending not proceeding"],
    ["something_new", "something new"],
  ])("knows if a change order with the status %s was refused", async (status, refusedAs) => {
    const order = { ...UNSIGNED, status };
    procoreHas(order);
    expect(await findChangeOrders("SC-101")).toMatchObject([{ refusedAs }]);
  });

  it("gives a link to the change order", async () => {
    const orders = await findChangeOrders("SC-101");
    expect(orders?.[0]?.source).toMatch(/\/work_order_contracts\/1\/change_orders\/commitment-change-orders\/110$/);
  });

  it("returns an empty list when there is no extra work", async () => {
    procoreHas();
    expect(await findChangeOrders("SC-101")).toEqual([]);
  });

  it("returns null when the contract does not exist", async () => {
    expect(await findChangeOrders("SC-999")).toBeNull();
  });
});
