"use client";

import { useState } from "react";
import { PAY_APPLICATIONS, PROJECT } from "@/demo";
import { NO_ANSWERS, type PmAnswers, type Settlement, settle } from "@/review/settle";
import { LiveSteps } from "./LiveSteps";
import { PayAppRow } from "./PayAppRow";
import { ReviewPanel } from "./ReviewPanel";
import { SourceLink } from "./SourceLink";
import { Totals } from "./Totals";
import { useReviews } from "./useReviews";

/** The monthly run: one review per pay application, then the answers of the project manager. */
export function PayRun() {
  const { stateOf, run } = useReviews();
  const [answers, setAnswers] = useState<Record<string, PmAnswers>>({});
  const [selectedId, setSelectedId] = useState(PAY_APPLICATIONS[0]!.id);

  const answersOf = (id: string) => answers[id] ?? NO_ANSWERS;
  const settlementOf = (id: string): Settlement | null => {
    const state = stateOf(id);
    return state.step === "done" ? settle(state.review.records, state.review.findings, answersOf(id)) : null;
  };

  function start(ids: string[]) {
    setAnswers((all) => ({ ...all, ...Object.fromEntries(ids.map((id) => [id, NO_ANSWERS])) }));
    for (const id of ids) void run(id);
  }

  const steps = PAY_APPLICATIONS.map(({ id }) => stateOf(id).step);
  const hasStarted = steps.some((step) => step !== "waiting");
  const isRunning = steps.includes("running");
  const settlements = PAY_APPLICATIONS.map(({ id }) => settlementOf(id));
  const selected = stateOf(selectedId);
  const settlement = settlementOf(selectedId);

  return (
    <>
      <section className="px-5 py-12 sm:px-10">
        <h1 className="max-w-3xl text-4xl leading-[1.08] tracking-[-0.035em] text-balance sm:text-[3.5rem]">
          How much of each pay application is safe to pay?
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">
          Three subcontractors ask to be paid for November 2026 on {PROJECT}. An agent checks each request against the
          contract, past billing, change orders, insurance and lien waivers. The insurance is checked by{" "}
          <SourceLink href="https://coicheck.vercel.app">coicheck</SourceLink>, my other tool.
        </p>
        <button
          type="button"
          disabled={isRunning}
          onClick={() => start(PAY_APPLICATIONS.map(({ id }) => id))}
          className="mt-8 cursor-pointer bg-green px-6 py-3 font-medium text-ink disabled:cursor-default disabled:opacity-50"
        >
          {isRunning ? "Checking..." : hasStarted ? "Run again" : "Run now"}
        </button>
      </section>
      <Totals settlements={settlements} />
      <div className="crossed-top grid border-t border-line lg:grid-cols-[21rem_1fr]">
        <div className="border-line max-lg:border-b lg:border-r">
          <ul className="divide-y divide-line lg:sticky lg:top-0">
            {PAY_APPLICATIONS.map((payApp, index) => (
              <li key={payApp.id}>
                <PayAppRow
                  {...payApp}
                  state={stateOf(payApp.id)}
                  settlement={settlements[index] ?? null}
                  isSelected={payApp.id === selectedId}
                  onSelect={() => setSelectedId(payApp.id)}
                />
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 px-5 py-8 sm:px-10">
          {selected.step === "done" && settlement ? (
            <ReviewPanel
              key={selectedId}
              review={selected.review}
              trace={selected.trace}
              settlement={settlement}
              answers={answersOf(selectedId)}
              onAnswer={(next) => setAnswers((all) => ({ ...all, [selectedId]: next }))}
            />
          ) : (
            <LiveSteps payAppId={selectedId} state={selected} onRetry={() => start([selectedId])} />
          )}
        </div>
      </div>
    </>
  );
}
