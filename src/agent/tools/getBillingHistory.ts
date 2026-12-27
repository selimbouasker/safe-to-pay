import { tool } from "ai";
import { z } from "zod";
import { findBillingHistory } from "@/procore/billing";

/** Question 2: what was already billed? */
export const getBillingHistory = tool({
  description:
    "Reads what a subcontractor already billed on a contract and the general contractor approved: the total for each part of the work, the money kept back (retainage), and each past invoice. Approved does not mean the money was sent. Drafts are not included.",
  inputSchema: z.object({
    contractNumber: z.string().describe("Contract number written on the pay application, for example SC-101"),
  }),
  strict: true,
  execute: async ({ contractNumber }) =>
    (await findBillingHistory(contractNumber)) ?? { error: `No contract ${contractNumber} in Procore` },
});
