import { TOOL_LABELS } from "./toolLabels";
import type { ReviewState, ToolStatus } from "./useReviews";

type Props = { payAppId: string; state: ReviewState; onRetry: () => void };

/** What the agent is doing, step by step. Before the run, what it will do. */
export function LiveSteps({ payAppId, state, onRetry }: Props) {
  const tools = state.step === "running" ? state.tools : {};
  return (
    <>
      <h2 role="status" className="text-2xl tracking-[-0.03em]">
        {state.step === "running" ? "The agent is checking" : state.step === "failed" ? "The review stopped" : "What the agent will check"}
      </h2>
      {state.step === "failed" && (
        <p className="mt-2 text-problem">
          {state.message}{" "}
          <button type="button" onClick={onRetry} className="cursor-pointer font-medium underline">
            Try again
          </button>
        </p>
      )}
      <ul className="mt-5 divide-y divide-line border border-line">
        {Object.entries(TOOL_LABELS).map(([name, label]) => (
          <li key={name} className="flex items-center justify-between gap-4 px-4 py-3">
            <span className={tools[name] || state.step !== "running" ? "" : "text-muted"}>{label}</span>
            <StepIcon status={tools[name]} />
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm">
        <a
          href={`/demo/pay-applications/${payAppId}.pdf`}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-met underline"
        >
          Open the pay application
        </a>
      </p>
    </>
  );
}

function StepIcon({ status }: { status: ToolStatus | undefined }) {
  if (status === "running") {
    return <span role="img" aria-label="Running" className="size-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-met" />;
  }
  if (status === "done") return <span className="shrink-0 text-sm font-medium text-met">✓ Done</span>;
  if (status === "failed") return <span className="shrink-0 text-sm font-medium text-problem">✕ Failed</span>;
  return null;
}
