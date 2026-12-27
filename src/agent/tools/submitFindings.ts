import { tool } from "ai";
import { z } from "zod";

/** Last step of the agent. Code then calculates the verdict from these findings. */
export const submitFindings = tool({
  description: "Submits your findings and ends the review. Call it once, after all the checks.",
  inputSchema: z.object({
    changeOrderMatches: z
      .array(
        z.object({
          item: z.string().describe("Item number of the line on the pay application"),
          changeOrderNumber: z.string().describe("For example CO-03"),
          reason: z.string().describe("Why it is the same work, in one short sentence"),
        }),
      )
      .describe("Each billed line of extra work, with the change order for the same work, signed or not"),
    holds: z
      .array(
        z.object({
          item: z.string().describe("Item number of the line on the pay application"),
          reason: z.string().describe("The problem, in one short sentence"),
        }),
      )
      .describe("Lines to hold for a problem that the other checks do not see. Usually empty"),
    summary: z.string().describe("The one thing the project manager must know, in one short sentence without item numbers"),
  }),
  strict: true,
  execute: async (findings) => findings,
});
