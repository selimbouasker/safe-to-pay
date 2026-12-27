import { readdir } from "node:fs/promises";
import path from "node:path";
import { readPdf } from "@/documents/readPdf";
import { type LienWaiver, lienWaiverSchema } from "./schema";

const FOLDER = path.join(process.cwd(), "public/demo/lien-waivers");

/** Reads the waivers sent with a pay application. Returns an empty list when there are none. */
export async function readLienWaivers(payAppId: string): Promise<(LienWaiver & { file: string })[]> {
  // The name comes from the model: only open a folder that is really there.
  if (!(await readdir(FOLDER)).includes(payAppId)) return [];
  const files = (await readdir(path.join(FOLDER, payAppId))).filter((file) => file.endsWith(".pdf"));
  return Promise.all(
    files.map(async (file) => ({
      ...(await readPdf(path.join(FOLDER, payAppId, file), lienWaiverSchema)),
      file: `${payAppId}/${file}`,
    })),
  );
}
