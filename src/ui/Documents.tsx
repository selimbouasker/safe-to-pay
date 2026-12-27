import type { ReactNode } from "react";
import { usd } from "@/documents/usd";
import type { Records } from "@/review/settle";
import { BillingCard, ChangeOrderCard, ContractCard } from "./records";
import { SourceLink } from "./SourceLink";

/** Every record used for the verdict. */
export function Documents({ records }: { records: Records }) {
  const { payApplication, subcontract, billing, changeOrders, insurance, waivers } = records;
  return (
    <dl className="mt-4 divide-y divide-line border border-line text-sm">
      <Row label="Pay application">
        <SourceLink href={`/demo/pay-applications/${payApplication.file}`}>PDF</SourceLink>
      </Row>
      <Row label="Contract">
        <ContractCard contract={subcontract} />
      </Row>
      <Row label="Past billing">
        <BillingCard billing={billing} />
      </Row>
      <Row label="Change orders">
        {changeOrders.length === 0 && "None"}
        {changeOrders.map((order) => (
          <ChangeOrderCard key={order.id} order={order} label={order.number} />
        ))}
      </Row>
      <Row label="Insurance certificate">
        {insurance ? <SourceLink href={`/demo/certificates/${insurance.file}`}>PDF</SourceLink> : "None"}
      </Row>
      <Row label="Lien waivers">
        {waivers.length === 0 && "None"}
        {waivers.map((waiver) => (
          <SourceLink key={waiver.file} href={`/demo/lien-waivers/${waiver.file}`}>{`PDF, ${usd(waiver.amount)}`}</SourceLink>
        ))}
      </Row>
    </dl>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-3">
      <dt className="font-medium">{label}</dt>
      <dd className="flex flex-wrap gap-4">{children}</dd>
    </div>
  );
}
