import { usd } from "@/documents/usd";
import { draftEmail } from "@/email/draftEmail";
import type { Review } from "@/review/events";
import type { PmAnswers, SettledLine, Settlement } from "@/review/settle";
import { EmailDraft } from "./EmailDraft";
import { Evidence } from "./Evidence";
import { AgentTrace } from "./AgentTrace";
import { PmQuestions } from "./PmQuestions";
import type { Trace } from "./trace";
import { VERDICT_COLOR } from "./verdictColor";

type Props = {
  review: Review;
  trace: Trace;
  settlement: Settlement;
  answers: PmAnswers;
  onAnswer: (answers: PmAnswers) => void;
};

/** The result of one review: verdict, reasons, questions for the project manager, email. */
export function ReviewPanel({ review: { records, findings }, trace, settlement, answers, onAnswer }: Props) {
  const { verdict, safeToPay, requested, onHold, problems, lines, isFinal } = settlement;
  const held = lines.filter((line) => line.holdReason);
  const email =
    isFinal &&
    draftEmail(
      {
        number: records.payApplication.number,
        subcontractor: records.subcontract.subcontractor,
        project: records.subcontract.project,
      },
      settlement,
    );

  return (
    <div className="animate-reveal">
      <div role="status">
        <p className="text-muted">
          {isFinal ? "Final verdict" : "Proposed verdict"}, {records.subcontract.subcontractor}
        </p>
        <h2 className={`text-4xl tracking-[-0.035em] ${VERDICT_COLOR[verdict]}`}>
          {verdict}: {usd(safeToPay)}
        </h2>
        <p className="mt-1 text-muted">
          {usd(requested)} requested, {usd(onHold)} on hold, after retainage
        </p>
      </div>
      {problems.length > 0 && (
        <ul className="mt-5 divide-y divide-line border border-line">
          {problems.map((problem) => (
            <li key={problem} className="px-4 py-3 text-problem">
              {problem}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-5 text-sm font-medium">Note from the agent</p>
      <p className="mt-1 max-w-prose leading-relaxed">{findings.summary}</p>
      {problems.length === 0 && (
        <PmQuestions lines={lines} records={records} findings={findings} answers={answers} onAnswer={onAnswer} />
      )}
      {/* Below the questions: this list changes with the answers, and must not move the buttons. */}
      {held.length > 0 && <HeldLines lines={held} />}
      {email && <EmailDraft email={email} />}
      <Evidence records={records} />
      <details className="mt-8">
        <summary className="cursor-pointer text-xl tracking-[-0.03em]">What the agent did, turn by turn</summary>
        <AgentTrace trace={trace} />
        <p className="mt-4 text-sm text-muted">Then code took all the records and calculated the verdict, without AI.</p>
      </details>
    </div>
  );
}

function HeldLines({ lines }: { lines: SettledLine[] }) {
  return (
    <section className="mt-8">
      <h3 className="text-xl tracking-[-0.03em]">On hold</h3>
      <ul className="mt-3 divide-y divide-line border border-line">
        {lines.map((line) => (
          <li key={line.item} className="flex justify-between gap-4 px-4 py-3">
            <span>
              <span className="font-medium">{line.description}</span>
              <span className="block text-sm text-warning">{line.holdReason}</span>
            </span>
            <span className="tabular-nums">{usd(line.amount - line.safeAmount)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
