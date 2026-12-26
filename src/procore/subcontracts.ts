import { z } from "zod";
import { readProcore, setting } from "./client";

export type Subcontract = {
  number: string;
  trade: string;
  subcontractor: string;
  project: string;
  signed: boolean;
  /** Agreed price in US dollars, without extra work. */
  total: number;
  /** Share of each payment kept until the work is complete: 0.05 is 5%. */
  retainageRate: number;
  /** The price of each part of the work, called the schedule of values. */
  lines: { item: string; description: string; value: number }[];
  /** Page of the contract in Procore. */
  source: string;
};

/** Procore sends amounts as text, such as "20000.0". */
const amount = z.string().min(1).transform(Number).pipe(z.number());

const contractList = z.array(z.object({ id: z.number(), number: z.string().nullable() }));

const contractDetail = z.object({
  id: z.number(),
  number: z.string(),
  title: z.string(),
  executed: z.boolean(),
  vendor: z.object({ company: z.string() }),
  project: z.object({ name: z.string() }),
  retainage_percent: amount,
  grand_total: amount,
  line_items: z.array(z.object({ position: z.number(), description: z.string(), amount })),
});

/** Finds a contract by the number written on it, such as SC-101. Returns null when there is none. */
export async function findSubcontract(number: string): Promise<Subcontract | null> {
  const project = setting("PROCORE_PROJECT_ID");
  // raccourci: reads the first 100 contracts of the project. Beyond that, follow the pages.
  const contracts = contractList.parse(
    await readProcore(`/rest/v1.0/work_order_contracts?project_id=${project}&per_page=100`),
  );
  const match = contracts.find((contract) => contract.number === number);
  if (!match) return null;
  return toSubcontract(
    contractDetail.parse(await readProcore(`/rest/v1.0/work_order_contracts/${match.id}?project_id=${project}`)),
  );
}

function toSubcontract(contract: z.infer<typeof contractDetail>): Subcontract {
  return {
    number: contract.number,
    trade: contract.title,
    subcontractor: contract.vendor.company,
    project: contract.project.name,
    signed: contract.executed,
    total: contract.grand_total,
    retainageRate: contract.retainage_percent / 100,
    lines: contract.line_items
      .toSorted((a, b) => a.position - b.position)
      .map((line) => ({ item: String(line.position), description: line.description, value: line.amount })),
    source: contractPage(contract.id),
  };
}

function contractPage(id: number): string {
  const company = setting("PROCORE_COMPANY_ID");
  const project = setting("PROCORE_PROJECT_ID");
  return `https://sandbox.procore.com/webclients/host/companies/${company}/projects/${project}/tools/contracts/commitments/work_order_contracts/${id}`;
}
