import { describeOutput } from "./describeOutput";
import { TOOL_LABELS } from "./toolLabels";
import type { ToolCall, Trace } from "./trace";

/** The loop of the agent, for technical readers: what Claude asked for, and what our functions returned. */
export function AgentTrace({ trace }: { trace: Trace }) {
  return (
    <ol className="mt-5 space-y-5">
      {trace.map((calls, index) => (
        // Turns are only added at the end, so the index never changes.
        <li key={index}>
          <p className="text-sm text-muted">
            Turn {index + 1}: Claude asked for {calls.length} tool{calls.length === 1 ? "" : "s"}
          </p>
          <ul className="mt-2 divide-y divide-line border border-line">
            {calls.map((call) => (
              <CallRow key={call.id} call={call} />
            ))}
          </ul>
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
        {result && (
          <span className={`shrink-0 text-sm tabular-nums ${result.failed ? "text-problem" : "text-muted"}`}>
            {result.failed ? "✕ Failed" : describeTime(result.ms)}
          </span>
        )}
      </div>
      {result && !result.failed && <p className="mt-0.5 text-sm">{describeOutput(name, result.output)}</p>}
      <details className="mt-1 text-sm text-muted">
        <summary className="cursor-pointer font-mono text-xs">{name}</summary>
        <Json title="Asked by Claude" value={input} />
        {result && !result.failed && <Json title="Returned by our function" value={result.output} />}
      </details>
    </li>
  );
}

/** A document that was already read is kept in memory: it has no real reading time to show. */
function describeTime(ms: number): string {
  return ms < 50 ? "" : `${(ms / 1000).toFixed(1)} s`;
}

function Json({ title, value }: { title: string; value: unknown }) {
  return (
    <>
      <p className="mt-3 font-medium">{title}</p>
      <pre className="mt-1 max-h-72 overflow-auto bg-mist p-3 text-xs leading-relaxed">{JSON.stringify(value, null, 2)}</pre>
    </>
  );
}
