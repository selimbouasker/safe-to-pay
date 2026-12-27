import { usd } from "@/documents/usd";
import type { BillingHistory } from "@/procore/billing";
import type { ChangeOrder } from "@/procore/changeOrders";
import type { Subcontract } from "@/procore/subcontracts";
import { AmountTable, RecordCard } from "./RecordCard";

export function ChangeOrderCard({ order, label }: { order: ChangeOrder; label: string }) {
  return (
    <RecordCard label={label} title={order.number}>
      {/* Procore repeats the number in the title: "CO-07: 20 additional receptacles". */}
      <p className="mt-3">{order.title.replace(`${order.number}: `, "")}</p>
      <p className="mt-3 text-2xl tracking-[-0.03em] tabular-nums">{usd(order.amount)}</p>
      <SignedStatus order={order} />
      {order.notes && <p className="mt-4 border-l-2 border-line pl-4 text-sm leading-relaxed text-muted">{order.notes}</p>}
    </RecordCard>
  );
}

export function SignedStatus({ order }: { order: ChangeOrder }) {
  if (order.refusedAs) return <p className="text-sm font-medium text-problem">✕ Marked "{order.refusedAs}" in Procore</p>;
  return order.signed ? (
    <p className="text-sm font-medium text-met">✓ Signed{order.signedOn && ` on ${order.signedOn}`}</p>
  ) : (
    <p className="text-sm font-medium text-warning">! Not signed</p>
  );
}

export function ContractCard({ contract }: { contract: Subcontract }) {
  return (
    <RecordCard label={contract.number} title={`Contract ${contract.number}, ${contract.trade}`}>
      <p className="mt-3 text-sm text-muted">
        {contract.subcontractor}, {contract.signed ? "signed" : "not signed"}. {contract.retainageRate * 100}% of each
        payment is kept until the end.
      </p>
      <AmountTable
        rows={[
          ...contract.lines.map((line) => ({ label: line.description, amount: usd(line.value) })),
          { label: "Total", amount: usd(contract.total) },
        ]}
      />
    </RecordCard>
  );
}

export function BillingCard({ billing }: { billing: BillingHistory }) {
  const count = billing.invoices.length;
  return (
    <RecordCard label={`${count} invoice${count === 1 ? "" : "s"}`} title="Approved invoices">
      <AmountTable
        rows={[
          ...billing.invoices.map(({ number, from, to, approved }) => ({
            label: `${number}, ${from} to ${to}`,
            amount: usd(approved),
          })),
          { label: "Total after retainage", amount: usd(billing.approvedToDate) },
        ]}
      />
      <p className="mt-5 text-sm font-medium">Billed so far, before retainage</p>
      <AmountTable
        rows={billing.lines
          .filter((line) => line.billedToDate !== 0)
          .map((line) => ({ label: line.description, amount: usd(line.billedToDate) }))}
      />
    </RecordCard>
  );
}
