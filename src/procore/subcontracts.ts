import { z } from "zod";
import { readProcore, setting } from "./client";
import { amount, projectPage } from "./format";
import { readProcoreList } from "./list";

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
  const id = await findContractId(number);
  if (id === null) return null;
  const project = setting("PROCORE_PROJECT_ID");
  return toSubcontract(
    contractDetail.parse(await readProcore(`/rest/v1.0/work_order_contracts/${id}?project_id=${project}`)),
  );
}

/** Procore knows a contract by its own id, not by the number written on it. */
export async function findContractId(number: string): Promise<number | null> {
  const project = setting("PROCORE_PROJECT_ID");
  const contracts = contractList.parse(await readProcoreList(`/rest/v1.0/work_order_contracts?project_id=${project}`));
  return contracts.find((contract) => contract.number === number)?.id ?? null;
}

function toSubcontract(contract: z.infer<typeof contractDetail>): Subcontract {
  return {
    number: contract.number,
    trade: contract.title,
    subcontractor: contract.vendor.company,
    // Procore puts the project number first: "1234 - Alder Street".
    project: contract.project.name.replace(/^\d+ - /, ""),
    signed: contract.executed,
    total: contract.grand_total,
    retainageRate: contract.retainage_percent / 100,
    lines: contract.line_items
      .toSorted((a, b) => a.position - b.position)
      .map((line) => ({ item: String(line.position), description: line.description, value: line.amount })),
    source: projectPage(`contracts/commitments/work_order_contracts/${contract.id}`),
  };
}
