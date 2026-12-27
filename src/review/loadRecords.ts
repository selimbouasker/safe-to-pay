import { checkInsurance } from "@/insurance/checkInsurance";
import { readLienWaivers } from "@/lienWaivers/readLienWaivers";
import { readPayApplication } from "@/payApplications/readPayApplication";
import { findBillingHistory } from "@/procore/billing";
import { findChangeOrders } from "@/procore/changeOrders";
import { findSubcontract } from "@/procore/subcontracts";
import type { Records } from "./settle";

/** Collects every record of a pay application for the verdict, whatever the agent looked at. */
export async function loadRecords(payAppId: string): Promise<Records> {
  const payApplication = await readPayApplication(payAppId);
  if (!payApplication) throw new Error(`No pay application ${payAppId}`);
  const { contractNumber } = payApplication;
  const [subcontract, billing, changeOrders, insurance, waivers] = await Promise.all([
    findSubcontract(contractNumber),
    findBillingHistory(contractNumber),
    findChangeOrders(contractNumber),
    checkInsurance(contractNumber),
    readLienWaivers(payAppId),
  ]);
  if (!subcontract || !billing || !changeOrders) throw new Error(`No contract ${contractNumber} in Procore`);
  return { payApplication, subcontract, billing, changeOrders, insurance, waivers };
}
