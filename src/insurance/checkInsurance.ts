import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { REVIEW_DATE } from "@/demo";
import { once } from "@/documents/once";
import { REQUIREMENTS } from "./requirements";

const answerSchema = z.object({
  insuredName: z.string().nullable(),
  checks: z.array(
    z.object({
      coverage: z.string(),
      label: z.string(),
      status: z.enum(["met", "expiring", "not_met", "missing"]),
      required: z.string(),
      found: z.string(),
    }),
  ),
});

export type InsuranceCheck = z.infer<typeof answerSchema> & {
  /** True when every requirement of the contract is met on the review date. */
  insured: boolean;
  file: string;
};

/** Checks the certificate of a contract. The same certificate is only checked once. */
export function checkInsurance(contractNumber: string): Promise<InsuranceCheck | null> {
  return once(`insurance ${contractNumber}`, () => askCoicheck(contractNumber));
}

/** Sends the certificate and the contract's requirements to coicheck. Returns null when the contract is unknown. */
export async function askCoicheck(contractNumber: string): Promise<InsuranceCheck | null> {
  const requirements = Object.hasOwn(REQUIREMENTS, contractNumber) ? REQUIREMENTS[contractNumber] : undefined;
  if (!requirements) return null;
  const page = await readFile(path.join(process.cwd(), "public/demo/certificates", `${contractNumber}.jpg`));
  const body = new FormData();
  body.append("page", new Blob([new Uint8Array(page)], { type: "image/jpeg" }), "page.jpg");
  body.append("requirements", JSON.stringify(requirements));
  body.append("date", REVIEW_DATE);
  const response = await fetch(`${process.env.COICHECK_URL}/api/check`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.COICHECK_API_KEY}` },
    body,
  });
  if (!response.ok) throw new Error(`coicheck answered ${response.status}`);
  const answer = answerSchema.parse(await response.json());
  const insured =
    answer.checks.length > 0 && answer.checks.every(({ status }) => status === "met" || status === "expiring");
  return { ...answer, insured, file: `${contractNumber}.pdf` };
}
