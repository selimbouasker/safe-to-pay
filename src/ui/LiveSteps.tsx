import { describeOutput } from "./describeOutput";
import { SourceLink } from "./SourceLink";
import { Spinner } from "./Spinner";
import { TOOL_LABELS } from "./toolLabels";
import type { Trace } from "./trace";
import type { ReviewState } from "./useReviews";

type Props = { payAppId: string; state: ReviewState; onRetry: () => void };

/** Before the run, what the agent will check. During the run, what it finds. */
export function LiveSteps({ payAppId, state, onRetry }: Props) {
  const isRunning = state.step === "running";
  return (
    <>
      <h2 role="status" className="text-2xl tracking-[-0.03em]">
        {isRunning ? "The agent is checking" : state.step === "failed" ? "The review stopped" : "What the agent will check"}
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
        <Progress trace={state.trace} />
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

/** One line per check, with what was found. */
function Progress({ trace }: { trace: Trace }) {
  return (
    <ul className="mt-5 divide-y divide-line border border-line">
      {trace.flat().map(({ id, name, result }) => (
        <li key={id} className="flex animate-reveal items-center justify-between gap-6 px-4 py-3">
          <span className="font-medium">{TOOL_LABELS[name] ?? name}</span>
          {!result && <Spinner />}
          {result && (
            <span className={`text-right text-sm ${result.failed ? "text-problem" : "text-muted"}`}>
              {result.failed ? "Could not be read" : describeOutput(name, result.output)}
            </span>
          )}
        </li>
      ))}
      {trace.at(-1)?.length === 0 && (
        <li className="flex items-center justify-between gap-6 px-4 py-3 text-muted">
          The agent is thinking <Spinner />
        </li>
      )}
    </ul>
  );
}
