/** Opens the document that proves a finding, in a new tab. */
export function SourceLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="font-medium whitespace-nowrap text-met underline">
      {children}
    </a>
  );
}
