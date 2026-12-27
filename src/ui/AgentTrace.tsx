import { describeOutput } from "./describeOutput";
import { TOOL_LABELS } from "./toolLabels";
import type { ToolCall, Trace } from "./trace";

/** The loop of the agent, as it happens: what Claude asks for, and what our functions return. */
export function AgentTrace({ trace }: { trace: Trace }) {
  return (
    <ol className="mt-5 space-y-5">
      {trace.map((calls, index) => (
        // Turns are only added at the end, so the index never changes.
        <li key={index} className="animate-reveal">
          <p className="text-sm text-muted">
            Turn {index + 1}
            {calls.length > 0 && `: Claude asked for ${calls.length} tool${calls.length === 1 ? "" : "s"}`}
          </p>
          {calls.length === 0 ? (
            <p className="mt-2 flex items-center gap-3 border border-line px-4 py-3">
              <Spinner /> Claude is thinking
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-line border border-line">
              {calls.map((call) => (
                <CallRow key={call.id} call={call} />
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}

function CallRow({ call: { name, input, result } }: { call: ToolCall }) {
  return (
    <li className="px-4 py-3">
      <div className="flex items-center justify-between gap-4">
        <span className="font-medium">{TOOL_LABELS[name] ?? name}</span>
        {result ? (
          <span className={`shrink-0 text-sm tabular-nums ${result.failed ? "text-problem" : "text-muted"}`}>
            {result.failed ? "✕ Failed" : describeTime(name, result.ms)}
          </span>
        ) : (
          <Spinner />
        )}
      </div>
      {result && !result.failed && <p className="mt-0.5 text-sm">{describeOutput(name, result.output)}</p>}
      <details className="mt-1 text-sm text-muted">
        <summary className="cursor-pointer">{name}</summary>
        <Json title="Asked by Claude" value={input} />
        {result && !result.failed && <Json title="Returned by our function" value={result.output} />}
      </details>
    </li>
  );
}

/** Procore, coicheck and Claude never answer in less than 50 ms: a faster answer comes from the memory of the app. */
function describeTime(name: string, ms: number): string {
  if (name === "submit_findings") return "";
  return ms < 50 ? "Already read, kept in memory" : `${(ms / 1000).toFixed(1)} s`;
}

function Json({ title, value }: { title: string; value: unknown }) {
  return (
    <>
      <p className="mt-3 font-medium">{title}</p>
      <pre className="mt-1 max-h-72 overflow-auto bg-mist p-3 text-xs leading-relaxed">{JSON.stringify(value, null, 2)}</pre>
    </>
  );
}

function Spinner() {
  return (
    <span
      role="img"
      aria-label="Running"
      className="size-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-met"
    />
  );
}
