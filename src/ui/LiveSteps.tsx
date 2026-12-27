import { AgentTrace } from "./AgentTrace";
import { SourceLink } from "./SourceLink";
import { TOOL_LABELS } from "./toolLabels";
import type { ReviewState } from "./useReviews";

type Props = { payAppId: string; state: ReviewState; onRetry: () => void };

/** Before the run, what the agent can do. During the run, what it really does. */
export function LiveSteps({ payAppId, state, onRetry }: Props) {
  const isRunning = state.step === "running";
  return (
    <>
      <h2 role="status" className="text-2xl tracking-[-0.03em]">
        {isRunning ? "The agent is checking" : state.step === "failed" ? "The review stopped" : "Tools of the agent"}
      </h2>
      {state.step === "failed" && (
        <p className="mt-2 text-problem">
          {state.message}{" "}
          <button type="button" onClick={onRetry} className="cursor-pointer font-medium underline">
            Try again
          </button>
        </p>
      )}
      {isRunning ? (
        <AgentTrace trace={state.trace} />
      ) : (
        <ul className="mt-5 divide-y divide-line border border-line">
          {Object.values(TOOL_LABELS).map((label) => (
            <li key={label} className="px-4 py-3">
              {label}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-sm">
        <SourceLink href={`/demo/pay-applications/${payAppId}.pdf`}>Open the pay application</SourceLink>
      </p>
    </>
  );
}
