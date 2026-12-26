import { z } from "zod";
import { readProcore, setting } from "./client";
import { amount, projectPage } from "./format";
import { readProcoreList } from "./list";
import { findContractId } from "./subcontracts";

export type BillingHistory = {
  /** Sum of the approved payments in US dollars, after retainage. */
  approvedToDate: number;
  /** Money kept back so far, paid when the work is complete. */
  retainedToDate: number;
  /** Amount billed so far for each part of the work, before retainage. */
  lines: { item: string; description: string; billedToDate: number; changeOrderId: number | null }[];
  /** Approved invoices, oldest first. */
  invoices: { number: string; from: string; to: string; approved: number; source: string }[];
};

/** Procore has two ways to approve an invoice: as it is, or with remarks. */
const APPROVED = ["approved", "approved_as_noted"];

/** Procore calls a sub's invoice a "requisition". */
const invoiceList = z.array(
  z.object({
    id: z.number(),
    number: z.number(),
    invoice_number: z.string(),
    status: z.string(),
    commitment_id: z.number(),
    requisition_start: z.string(),
    requisition_end: z.string(),
    summary: z.object({ current_payment_due: amount, total_retainage: amount }),
  }),
);

const invoiceLines = z.array(
  z.object({
    position: z.number(),
    description_of_work: z.string(),
    total_completed_and_stored_to_date: amount,
  }),
);

const changeOrderLines = z.array(invoiceLines.element.extend({ change_order_package_id: z.number() }));

/** Finds what was already billed and approved on a contract. Returns null when the contract does not exist. */
export async function findBillingHistory(contractNumber: string): Promise<BillingHistory | null> {
  const contractId = await findContractId(contractNumber);
  if (contractId === null) return null;
  const invoices = await readApprovedInvoices(contractId);
  const latest = invoices.at(-1);
  return {
    approvedToDate: invoices.reduce((sum, invoice) => sum + invoice.summary.current_payment_due, 0),
    retainedToDate: latest?.summary.total_retainage ?? 0,
    lines: latest ? await readLines(latest.id) : [],
    invoices: invoices.map((invoice) => ({
      number: invoice.invoice_number,
      from: invoice.requisition_start,
      to: invoice.requisition_end,
      approved: invoice.summary.current_payment_due,
      source: projectPage(`invoicing/requisitions/${contractId}/${invoice.id}`),
    })),
  };
}

async function readApprovedInvoices(contractId: number) {
  const project = setting("PROCORE_PROJECT_ID");
  const invoices = invoiceList.parse(await readProcoreList(`/rest/v1.0/requisitions?project_id=${project}`));
  return invoices
    .filter((invoice) => invoice.commitment_id === contractId && APPROVED.includes(invoice.status))
    .toSorted((a, b) => a.number - b.number);
}

/** Each invoice carries the totals since the start, so the latest one is enough. */
async function readLines(invoiceId: number): Promise<BillingHistory["lines"]> {
  const project = setting("PROCORE_PROJECT_ID");
  const read = (kind: string) => readProcore(`/rest/v1.0/requisitions/${invoiceId}/${kind}?project_id=${project}`);
  const [work, extraWork] = await Promise.all([read("contract_detail_items"), read("change_order_items")]);
  const workLines = invoiceLines.parse(work).map((line) => ({ ...line, change_order_package_id: null }));
  return [...workLines, ...changeOrderLines.parse(extraWork)]
    .toSorted((a, b) => a.position - b.position)
    .map((line) => ({
      item: String(line.position),
      description: line.description_of_work,
      billedToDate: line.total_completed_and_stored_to_date,
      changeOrderId: line.change_order_package_id,
    }));
}
