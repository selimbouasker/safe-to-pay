import { type ReactNode, useRef } from "react";

type Props = { label: string; title: string; children: ReactNode };

/** A link that opens a Procore record in the app, because a visitor has no Procore account. */
export function RecordCard({ label, title, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="cursor-pointer text-left font-medium text-met underline"
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-label={title}
        // A click on the dark background, outside the card, closes it.
        onClick={(event) => event.target === dialog.current && dialog.current.close()}
        className="m-auto w-[min(36rem,calc(100vw-2rem))] border border-line bg-white text-base text-ink backdrop:bg-ink/40"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-muted">From Procore</p>
              <h3 className="text-2xl tracking-[-0.03em]">{title}</h3>
            </div>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="cursor-pointer text-sm font-medium text-met underline"
            >
              Close
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}

/** Lines of a record, with an amount on the right. */
export function AmountTable({ rows }: { rows: { label: string; amount: string }[] }) {
  return (
    <dl className="mt-4 divide-y divide-line border border-line text-sm">
      {rows.map(({ label, amount }) => (
        <div key={label} className="flex justify-between gap-4 px-4 py-2.5">
          <dt>{label}</dt>
          <dd className="tabular-nums">{amount}</dd>
        </div>
      ))}
    </dl>
  );
}
