import type { Requirements } from "@/rules/requirements";

/** One line of the contract price breakdown, called the schedule of values. Amounts are in US dollars. */
export type ScheduleLine = { item: string; description: string; value: number };

export type Subcontract = {
  id: string;
  project: string;
  subcontractor: string;
  trade: string;
  schedule: ScheduleLine[];
  /** Share of each payment kept until the work is complete: 0.05 is 5%. */
  retainageRate: number;
  insurance: Requirements;
};

export type BilledLine = {
  item: string;
  description: string;
  /** What the subcontractor says it had billed before this application. */
  previouslyBilled: number;
  thisPeriod: number;
};

/** A subcontractor's monthly payment request. */
export type PayApplication = {
  id: string;
  subcontractId: string;
  number: number;
  periodEnd: string;
  note: string;
  lines: BilledLine[];
};

/** What our own books say was billed before. */
export type PriorBilling = { application: number; periodEnd: string; item: string; amount: number };

/** Extra work agreed after the contract. It can only be paid once signed. */
export type ChangeOrder = {
  id: string;
  description: string;
  amount: number;
  signedOn: string | null;
  history: string[];
};

/** Everything the agent can read. It has no way to write. Another ERP only needs these functions. */
export type Erp = {
  /** The day the pay applications are reviewed, YYYY-MM-DD. */
  reviewDate: string;
  listPayApplications(): Promise<PayApplication[]>;
  getPayApplication(id: string): Promise<PayApplication | null>;
  getSubcontract(id: string): Promise<Subcontract | null>;
  listPriorBillings(subcontractId: string): Promise<PriorBilling[]>;
  listChangeOrders(subcontractId: string): Promise<ChangeOrder[]>;
  /** Page images of the certificate of insurance on file. */
  getCertificatePages(subcontractId: string): Promise<Uint8Array[]>;
};
