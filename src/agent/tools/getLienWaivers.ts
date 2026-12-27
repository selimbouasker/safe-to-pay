import { tool } from "ai";
import { z } from "zod";
import { readLienWaivers } from "@/lienWaivers/readLienWaivers";

/** Question 5: are both lien waivers there? */
export const getLienWaivers = tool({
  description:
    "Reads the lien waivers sent with a pay application. Two are expected: a conditional one for the payment requested now, and an unconditional one for the last payment received. An empty list means none was sent.",
  inputSchema: z.object({
    payAppId: z.string().describe("Name of the pay application, for example harborline-november"),
  }),
  strict: true,
  execute: async ({ payAppId }) => readLienWaivers(payAppId),
});
