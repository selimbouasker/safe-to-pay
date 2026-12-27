import { usd } from "@/documents/usd";
import type { Settlement } from "@/review/settle";
import { TOOL_LABELS } from "./toolLabels";
import type { ReviewState } from "./useReviews";
import { VERDICT_COLOR } from "./verdictColor";

type Props = {
  subcontractor: string;
  trade: string;
  state: ReviewState;
  settlement: Settlement | null;
  isSelected: boolean;
  onSelect: () => void;
};

export function PayAppRow({ subcontractor, trade, state, settlement, isSelected, onSelect }: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className={`block w-full cursor-pointer px-5 py-5 text-left transition-colors hover:bg-mist sm:pl-10 ${isSelected ? "bg-mist" : ""}`}
    >
      <span className="block font-medium">{subcontractor}</span>
      <span className="block text-sm text-muted">{trade}</span>
      <span className="mt-2 flex items-baseline justify-between gap-3 text-sm">
        {settlement ? (
          <>
            <span className={`font-medium ${VERDICT_COLOR[settlement.verdict]}`}>{settlement.verdict}</span>
            <span className="tabular-nums">
              {usd(settlement.safeToPay)} <span className="text-muted">of {usd(settlement.requested)}</span>
            </span>
          </>
        ) : (
          <span className={state.step === "failed" ? "text-problem" : "text-muted"}>{describe(state)}</span>
        )}
      </span>
    </button>
  );
}

function describe(state: ReviewState): string {
  if (state.step === "failed") return "Stopped";
  if (state.step !== "running") return "Not checked yet";
  const current = state.trace.at(-1)?.findLast((call) => !call.result);
  return current ? `Checking: ${TOOL_LABELS[current.name] ?? current.name}` : "Thinking";
}
