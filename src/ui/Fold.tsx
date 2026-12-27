import type { ReactNode } from "react";

/** A closed section at the bottom of a review, for the readers who want more. */
export function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="mt-6 border-t border-line pt-5">
      <summary className="cursor-pointer text-xl tracking-[-0.03em]">{title}</summary>
      {children}
    </details>
  );
}
