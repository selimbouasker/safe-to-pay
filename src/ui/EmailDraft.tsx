import { useState } from "react";
import type { Email } from "@/email/draftEmail";

export function EmailDraft({ email }: { email: Email }) {
  const [copiedBody, setCopiedBody] = useState<string | null>(null);

  async function copy() {
    await navigator.clipboard.writeText(`${email.subject}\n\n${email.body}`);
    setCopiedBody(email.body);
  }

  return (
    <section className="mt-8 border border-line p-5">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-xl tracking-[-0.03em]">Email for the subcontractor</h3>
        <button type="button" onClick={copy} className="shrink-0 cursor-pointer bg-green px-4 py-2 text-sm font-medium text-ink">
          {copiedBody === email.body ? "Copied" : "Copy email"}
        </button>
      </div>
      <p className="mt-4 font-medium">{email.subject}</p>
      <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-muted">{email.body}</p>
    </section>
  );
}
