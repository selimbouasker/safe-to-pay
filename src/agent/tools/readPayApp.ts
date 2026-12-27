import { tool } from "ai";
import { z } from "zod";
import { readPayApplication } from "@/payApplications/readPayApplication";

export const readPayApp = tool({
  description:
    "Reads a pay application sent by a subcontractor as a PDF: each billed line, the summary, the signature and the note. It is a claim to check, not a source of truth. `mathProblems` lists the totals that do not add up.",
  inputSchema: z.object({
    payAppId: z.string().describe("Name of the pay application, for example harborline-november"),
  }),
  strict: true,
  execute: async ({ payAppId }) =>
    (await readPayApplication(payAppId)) ?? { error: `No pay application ${payAppId}` },
});
