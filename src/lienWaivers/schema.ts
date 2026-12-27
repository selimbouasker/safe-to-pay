import { z } from "zod";

/** What a lien waiver says: the sub gives up the right to block the building for one payment. */
export const lienWaiverSchema = z.object({
  type: z
    .enum(["conditional progress", "unconditional progress", "other"])
    .describe("From the title. Conditional: valid once paid. Unconditional: already paid. Other: any other document"),
  claimant: z.string().describe("Company that gives up its rights"),
  amount: z.number().describe("Amount in US dollars, exactly as printed"),
  throughDate: z.string().describe("The work is covered until this date, as YYYY-MM-DD"),
  signedOn: z.string().nullable().describe("Date of signature as YYYY-MM-DD, null when the signature or its date is empty"),
});

export type LienWaiver = z.infer<typeof lienWaiverSchema>;
