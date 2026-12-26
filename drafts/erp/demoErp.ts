import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PAY_APPLICATIONS, REVIEW_DATE, SUBCONTRACTS } from "./demoRecords";
import type { Erp } from "./erp";

const CERTIFICATES_DIR = join(process.cwd(), "public", "samples");

/** A made-up ERP, held in memory. */
export const demoErp: Erp = {
  reviewDate: REVIEW_DATE,
  listPayApplications: async () => PAY_APPLICATIONS,
  getPayApplication: async (id) => PAY_APPLICATIONS.find((application) => application.id === id) ?? null,
  getSubcontract: async (id) => findRecord(id)?.subcontract ?? null,
  listPriorBillings: async (id) => findRecord(id)?.priorBillings ?? [],
  listChangeOrders: async (id) => findRecord(id)?.changeOrders ?? [],
  getCertificatePages: async (id) => {
    const record = findRecord(id);
    return record ? [await readFile(join(CERTIFICATES_DIR, record.certificateFile))] : [];
  },
};

function findRecord(subcontractId: string) {
  return SUBCONTRACTS.find((record) => record.subcontract.id === subcontractId);
}
