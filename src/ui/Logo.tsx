/** A green tile with a question mark that ends in a check. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 28 28" className="h-7" aria-hidden="true">
        <path d="M0 0h28v28H0z" className="fill-green" />
        <path d="M7 14.5l5 5L21.5 9" fill="none" strokeWidth="2.8" className="stroke-ink" />
      </svg>
      <span className="text-[1.35rem] font-medium tracking-[-0.045em]">Safe to pay?</span>
    </span>
  );
}
