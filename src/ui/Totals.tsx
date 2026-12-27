import { usd } from "@/documents/usd";
import type { Settlement } from "@/review/settle";

/** Totals of the run. Empty until every review is done, so a partial sum is never shown as the total. */
export function Totals({ settlements }: { settlements: (Settlement | null)[] }) {
  const done = settlements.filter((settlement) => settlement !== null);
  const isComplete = done.length === settlements.length;
  const total = (key: "requested" | "safeToPay" | "onHold") =>
    isComplete ? usd(done.reduce((sum, settlement) => sum + settlement[key], 0)) : "-";
  const isFinal = isComplete && done.every((settlement) => settlement.isFinal);

  return (
    <dl className="crossed-top grid border-t border-line sm:grid-cols-3 sm:divide-x sm:divide-line">
      <Total label="Requested" value={total("requested")} />
      <Total label={isFinal ? "Safe to pay" : "Safe to pay, proposed"} value={total("safeToPay")} color="text-met" />
      <Total label="On hold" value={total("onHold")} />
    </dl>
  );
}

function Total({ label, value, color = "" }: { label: string; value: string; color?: string }) {
  return (
    <div className="px-5 py-5 sm:px-10">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`mt-1 text-3xl tracking-[-0.035em] tabular-nums ${color}`}>{value}</dd>
    </div>
  );
}
