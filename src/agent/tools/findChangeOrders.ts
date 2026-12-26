import { tool } from "ai";
import { z } from "zod";
import { findChangeOrders as readChangeOrders } from "@/procore/changeOrders";

/** Question 3: is the extra work approved? */
export const findChangeOrders = tool({
  description:
    "Lists all the change orders (extra work) of a contract, with their price and whether they are signed. The subcontractor may describe the same work with other words. Only `signed` tells if a change order is signed: a go-ahead in the notes is not a signature.",
  inputSchema: z.object({
    contractNumber: z.string().describe("Contract number written on the pay application, for example SC-101"),
  }),
  strict: true,
  execute: async ({ contractNumber }) =>
    (await readChangeOrders(contractNumber)) ?? { error: `No contract ${contractNumber} in Procore` },
});
