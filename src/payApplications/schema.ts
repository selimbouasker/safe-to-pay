import { z } from "zod";

const dollars = z.number().describe("Amount in US dollars, exactly as printed");
const day = z.string().describe("Date as YYYY-MM-DD");

/** What a pay application says. It is the sub's claim: nothing here is checked against our records yet. */
export const payApplicationSchema = z.object({
  subcontractor: z.string(),
  contractNumber: z.string().describe("For example SC-101"),
  number: z.number().describe("Pay application number"),
  periodStart: day,
  periodEnd: day,
  lines: z.array(
    z.object({
      item: z.string(),
      description: z.string(),
      isChangeOrder: z.boolean().describe("True when the line is listed under change orders"),
      scheduledValue: dollars,
      billedBefore: dollars,
      thisPeriod: dollars,
      storedMaterials: dollars,
    }),
  ),
  summary: z.object({
    originalContractSum: dollars,
    changeOrders: dollars,
    contractSumToDate: dollars,
    completedToDate: dollars,
    retainage: dollars,
    earnedLessRetainage: dollars,
    previousPayments: dollars,
    paymentDue: dollars,
  }),
  signedOn: day.nullable().describe("Date of the sub's signature, null when it is not signed"),
  note: z.string().nullable().describe("Free text written by the sub, null when there is none"),
});

export type PayApplication = z.infer<typeof payApplicationSchema>;
