import { z } from "zod";
import { readProcore, setting } from "./client";
import { amount, projectPage } from "./format";
import { readProcoreList } from "./list";
import { findContractId } from "./subcontracts";

export type ChangeOrder = {
  /** Procore's own id, also found in the billing history. */
  id: number;
  number: string;
  title: string;
  /** Price of the extra work in US dollars. */
  amount: number;
  /** True only when Procore says both approved and executed (signed by both parties). */
  signed: boolean;
  signedOn: string | null;
  /** The Procore status when it is closed without approval, such as "rejected". Nobody can pay it, not even after a yes. */
  refusedAs: string | null;
  /** What people wrote about it. A go-ahead here is not a signature. */
  notes: string;
  /** Page of the change order in Procore. */
  source: string;
};

const changeOrderList = z.array(z.object({ id: z.number(), singleton_potential_change_order_id: z.number() }));

const changeOrderDetail = z.object({
  id: z.number(),
  number: z.string(),
  title: z.string(),
  description: z.string().nullish(),
  status: z.string(),
  executed: z.boolean(),
  grand_total: amount,
  signed_change_order_received_date: z.string().nullish(),
});

/** Finds all the extra work of a contract, signed or not. Returns null when the contract does not exist. */
export async function findChangeOrders(contractNumber: string): Promise<ChangeOrder[] | null> {
  const contractId = await findContractId(contractNumber);
  if (contractId === null) return null;
  const query = `project_id=${setting("PROCORE_PROJECT_ID")}&contract_id=${contractId}`;
  const list = changeOrderList.parse(await readProcoreList(`/rest/v1.0/change_order_packages?${query}`));
  const orders = await Promise.all(
    list.map(async ({ id, singleton_potential_change_order_id: pageId }) => {
      const order = changeOrderDetail.parse(await readProcore(`/rest/v1.0/change_order_packages/${id}?${query}`));
      return toChangeOrder(order, contractId, pageId);
    }),
  );
  return orders.toSorted((a, b) => a.number.localeCompare(b.number));
}

/** Lists what is allowed, so a status we do not know is refused. */
function isOpen(status: string): boolean {
  if (status.includes("not_proceeding")) return false;
  return status === "approved" || status === "draft" || status.startsWith("pending");
}

function toChangeOrder(order: z.infer<typeof changeOrderDetail>, contractId: number, pageId: number): ChangeOrder {
  return {
    id: order.id,
    number: order.number,
    title: order.title,
    amount: order.grand_total,
    signed: order.status === "approved" && order.executed,
    signedOn: order.signed_change_order_received_date ?? null,
    refusedAs: isOpen(order.status) ? null : order.status.replaceAll("_", " "),
    notes: order.description ?? "",
    source: projectPage(
      `contracts/commitments/work_order_contracts/${contractId}/change_orders/commitment-change-orders/${pageId}`,
    ),
  };
}
