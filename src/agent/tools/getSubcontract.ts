import { tool } from "ai";
import { z } from "zod";
import { findSubcontract } from "@/procore/subcontracts";

/** Question 1: what did we agree to pay? */
export const getSubcontract = tool({
  description:
    "Reads the signed contract with a subcontractor: the agreed price of each part of the work, and the share of each payment kept until the end (retainage). Extra work is not included.",
  inputSchema: z.object({
    contractNumber: z.string().describe("Contract number written on the pay application, for example SC-101"),
  }),
  strict: true,
  execute: async ({ contractNumber }) =>
    (await findSubcontract(contractNumber)) ?? { error: `No contract ${contractNumber} in Procore` },
});
