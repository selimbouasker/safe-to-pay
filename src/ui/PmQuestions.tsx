import { usd } from "@/documents/usd";
import type { Records, PmAnswers, SettledLine } from "@/review/settle";
import type { Review } from "@/review/events";
import { SourceLink } from "./SourceLink";

type Props = {
  lines: SettledLine[];
  records: Records;
  findings: Review["findings"];
  answers: PmAnswers;
  onAnswer: (answers: PmAnswers) => void;
};

/** The two things only the project manager knows: is the work done, and is the extra work approved? */
export function PmQuestions({ lines, records, findings, answers, onAnswer }: Props) {
  const contractWork = lines.filter((line) => !line.isExtraWork);
  const extraWork = lines.filter((line) => line.isExtraWork);

  function setProgress(item: string, percent: number | undefined) {
    const { [item]: _previous, ...others } = answers.progress;
    onAnswer({ ...answers, progress: percent === undefined ? others : { ...others, [item]: percent } });
  }

  return (
    <section className="mt-8">
      <h3 className="text-xl tracking-[-0.03em]">Questions for the project manager</h3>
      {contractWork.length > 0 && (
        <>
          <p className="mt-3 font-medium">How much of this work is really done?</p>
          <ul className="mt-2 divide-y divide-line border border-line">
            {contractWork.map((line) => (
              <li key={line.item} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
                <span>
                  <span className="block font-medium">{line.description}</span>
                  <span className="block text-sm text-muted">
                    {usd(line.amount)} billed this month. The sub claims {line.claimedPercent}% done in total.
                  </span>
                </span>
                <span className="flex items-center gap-3 text-sm">
                  <button
                    type="button"
                    onClick={() => setProgress(line.item, line.claimedPercent)}
                    className="cursor-pointer font-medium text-met underline"
                  >
                    Agree
                  </button>
                  <span className="flex w-20 items-center border border-line px-2.5 py-1.5 focus-within:border-met">
                    <input
                      inputMode="numeric"
                      aria-label={`Real progress of ${line.description}, in percent`}
                      value={answers.progress[line.item] ?? ""}
                      onChange={(event) => setProgress(line.item, toPercent(event.target.value))}
                      className="w-full text-right tabular-nums outline-none"
                    />
                    %
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {extraWork.length > 0 && (
        <>
          <p className="mt-6 font-medium">Do you approve all the extra work?</p>
          <ul className="mt-2 divide-y divide-line border border-line">
            {extraWork.map((line) => (
              <ExtraWork key={line.item} line={line} records={records} findings={findings} />
            ))}
          </ul>
          <div className="mt-3 flex gap-3">
            {[true, false].map((approved) => (
              <button
                key={String(approved)}
                type="button"
                aria-pressed={answers.extraWorkApproved === approved}
                onClick={() => onAnswer({ ...answers, extraWorkApproved: approved })}
                className="cursor-pointer border border-line px-6 py-2 font-medium hover:bg-mist aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
              >
                {approved ? "Yes" : "No"}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function ExtraWork({ line, records, findings }: { line: SettledLine } & Pick<Props, "records" | "findings">) {
  const match = findings.changeOrderMatches.find(({ item }) => item === line.item);
  const order = records.changeOrders.find(({ number }) => number === match?.changeOrderNumber);
  return (
    <li className="px-4 py-3">
      <p className="flex justify-between gap-4 font-medium">
        <span>{line.description}</span>
        <span className="tabular-nums">{usd(line.amount)}</span>
      </p>
      {order ? (
        <div className="mt-1 space-y-1 text-sm text-muted">
          <p>
            The agent linked it to <SourceLink href={order.source}>{order.title}</SourceLink>
          </p>
          <p>{match?.reason}</p>
          {order.signed ? (
            <p className="font-medium text-met">✓ Signed{order.signedOn && ` on ${order.signedOn}`}</p>
          ) : (
            <>
              <p className="font-medium text-warning">! Not signed. If you say yes, you pay it without a signature.</p>
              {order.notes && <p>Notes in Procore: {order.notes}</p>}
            </>
          )}
        </div>
      ) : (
        <p className="mt-1 text-sm font-medium text-problem">
          ✕ No change order found. It stays on hold, whatever you answer.
        </p>
      )}
    </li>
  );
}

/** Keeps the digits only, up to 100. An empty field means no answer. */
function toPercent(text: string): number | undefined {
  const digits = text.replace(/\D/g, "");
  return digits === "" ? undefined : Math.min(Number(digits), 100);
}
