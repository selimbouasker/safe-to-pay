import { readdir } from "node:fs/promises";
import path from "node:path";
import { readPdf } from "@/documents/readPdf";
import { checkTotals } from "./checkTotals";
import { type PayApplication, payApplicationSchema } from "./schema";

const FOLDER = path.join(process.cwd(), "public/demo/pay-applications");

export type ReadPayApplication = PayApplication & {
  /** Totals that do not add up. */
  mathProblems: string[];
  file: string;
};

/** Reads a pay application PDF, such as "harborline-november". Returns null when there is no such file. */
export async function readPayApplication(id: string): Promise<ReadPayApplication | null> {
  const file = `${id}.pdf`;
  // The name comes from the model: only open a file that is really in the folder.
  if (!(await readdir(FOLDER)).includes(file)) return null;
  const payApplication = await readPdf(path.join(FOLDER, file), payApplicationSchema);
  return { ...payApplication, mathProblems: checkTotals(payApplication), file };
}
