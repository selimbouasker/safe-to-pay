import { tool } from "ai";
import { z } from "zod";
import { checkInsurance as askCoicheck } from "@/insurance/checkInsurance";

/** Question 4: is the sub insured? */
export const checkInsurance = tool({
  description:
    "Checks the insurance certificate of a subcontractor against the insurance required by its contract. `insured` is true only when every requirement is met. Compare `insuredName` with the subcontractor.",
  inputSchema: z.object({
    contractNumber: z.string().describe("Contract number written on the pay application, for example SC-101"),
  }),
  strict: true,
  execute: async ({ contractNumber }) =>
    (await askCoicheck(contractNumber)) ?? { error: `No certificate for contract ${contractNumber}` },
});
