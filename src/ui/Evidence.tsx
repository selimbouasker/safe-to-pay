import type { ReactNode } from "react";
import { usd } from "@/documents/usd";
import type { Records } from "@/review/settle";
import { SourceLink } from "./SourceLink";

/** What each record says, with a link to it. The verdict above already lists the problems. */
export function Evidence({ records }: { records: Records }) {
  const { payApplication, subcontract, billing, insurance, waivers } = records;
  const passed = insurance?.checks.filter(({ status }) => status === "met" || status === "expiring").length ?? 0;
  return (
    <section className="mt-8">
      <h3 className="text-xl tracking-[-0.03em]">What the agent read</h3>
      <dl className="mt-3 divide-y divide-line border border-line">
        <Row label="Pay application" link={<SourceLink href={`/demo/pay-applications/${payApplication.file}`}>Open PDF</SourceLink>}>
          Number {payApplication.number}, {usd(payApplication.summary.paymentDue)} requested after retainage
        </Row>
        <Row label="Contract" link={<SourceLink href={subcontract.source}>Open in Procore</SourceLink>}>
          {subcontract.number}, {usd(subcontract.total)}, {subcontract.signed ? "signed" : "not signed"}
        </Row>
        <Row
          label="Past billing"
          link={billing.invoices.map((invoice) => (
            <SourceLink key={invoice.number} href={invoice.source}>
              {invoice.number}
            </SourceLink>
          ))}
        >
          {usd(billing.approvedToDate)} approved, {usd(billing.retainedToDate)} retained
        </Row>
        <Row
          label="Insurance"
          link={insurance && <SourceLink href={`/demo/certificates/${insurance.file}`}>Open PDF</SourceLink>}
        >
          {insurance ? `${passed} of ${insurance.checks.length} requirements met, checked by coicheck` : "No certificate"}
        </Row>
        <Row
          label="Lien waivers"
          link={waivers.map((waiver) => (
            <SourceLink key={waiver.file} href={`/demo/lien-waivers/${waiver.file}`}>
              {usd(waiver.amount)}
            </SourceLink>
          ))}
        >
          {waivers.length === 0 ? "None received" : `${waivers.length} received`}
        </Row>
      </dl>
    </section>
  );
}

function Row({ label, link, children }: { label: string; link: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3 text-sm">
      <dt className="w-32 shrink-0 font-medium">{label}</dt>
      <dd className="min-w-48 flex-1 text-muted">{children}</dd>
      <dd className="flex flex-wrap gap-3">{link}</dd>
    </div>
  );
}
