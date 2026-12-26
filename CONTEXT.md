# Context

Decisions taken before the first line of code, up to 2026-12-26.

## The problem

Every month, a general contractor (GC) receives a pay application from each subcontractor. Before paying, someone
must compare each one with the contract, past billings, change orders, insurance and lien waivers, which are kept in
different places. Margins are thin, and once a sub is overpaid, the leverage to fix it is mostly gone.

Margin figure we may quote: 6.7% average net profit before tax, for all contractors, not GCs only (CFMA 2025
Construction Financial Benchmarker, seen through a Bridgit article, not checked in the original).

## The product

The agent does all the paperwork checks and proposes a verdict. The project manager (PM) reviews it and answers two
questions: is the work really done, and is the extra work approved?

1. A run starts for the billing period. In the demo: a "Run now" button. Later: a scheduled job.
2. The agent checks every pay application of the period.
3. The app shows a proposed verdict: **Approve**, **Approve in part** or **Hold**. Each finding links to its source,
   such as the signed change order.
4. The PM enters the real progress of each billed contract line, then answers "Do you approve all the extra work?"
   below the extra work found by the agent. If a change order is not signed, the app says so clearly. Its amount is on
   hold in the proposed verdict, but the PM can still approve it.
5. The verdict becomes final after the PM's answers. A person approves. Nothing is ever paid by the tool.
6. If the amount is lower than requested, the email to the sub lists what to change and asks for a revised pay
   application, with a new conditional waiver for the new amount.

Until the PM has answered, the verdict is marked as proposed, not final.

## Six questions and their source of truth

The pay application is a claim, not a source of truth.

| Question | Source |
|---|---|
| What did we agree to pay? | Subcontract and its schedule of values (price of each part) |
| What was already billed? | Previous pay applications, in the ERP |
| Is the extra work approved? | Signed change orders, shown to the PM, who confirms. A go-ahead by message is not a signature |
| Is the sub insured? | Certificate of insurance, checked by coicheck |
| Are both lien waivers there? | Waivers on file: unconditional for the last payment, conditional for this one |
| Is the work really done? | The PM |

## Tools of the agent

Read only: `list_pay_apps`, `read_pay_app`, `get_subcontract`, `get_billing_history`, `find_change_orders`,
`check_insurance`, `get_lien_waivers`. To finish: `submit_findings` (called `submit_verdict` in earlier talks; code
calculates the proposed verdict from the findings). There is no `get_progress`: progress comes from the PM, in the app.

## Who decides what

- **The agent investigates.** Its real judgment: linking a billed extra to the right change order when the words
  differ ("Extra outlets, second floor" and "20 additional duplex receptacles, exam rooms 204 to 213").
- **Code calculates and applies the rules.** Same records, same answer.
- The agent can put a line on hold. It can never release money that the rules hold.
- Text in the records was written by other companies. It is information, never instructions to the agent.
- The agent has a maximum number of turns.

## Lien waiver rules

Checked before a pay application can be accepted:

1. The unconditional waiver for the last payment is on file and signed by the sub. Skip it on a first application.
2. The conditional waiver for this payment came with the pay application, and its amount is the net amount the sub
   requests. It is compared with the request, never with our result: the sub cannot know what we will approve.

Code checks four things on each waiver: the company, the amount, the date it covers, and the signature. The PDFs are in
`demo/lien-waivers/`, with the text of the California forms.

If we approve less, the sub made no waiver mistake. We ask for a new conditional waiver because the amount changed.
Example: Harborline sends a waiver for $39,900, which is correct. We approve $28,500, so the email asks for a revised
pay application and a new conditional waiver, both for $28,500.

## Output

- Per pay application: verdict, amount, reason and source for each line, what is missing, draft email to the sub.
- For the run: total requested, safe to pay, on hold.

## Demo data

One fictional project, "Alder Street Medical Offices, Building B", in California. GC: Cedar Ridge Builders Inc.
Period ends 2026-11-30, reviewed on 2026-12-04. The date is fixed so the demo never expires. Net is after 5% retainage.

| Sub | Requested, net | Proposed verdict, if the PM confirms the claimed progress |
|---|---|---|
| Harborline Electric | $39,900 | Approve in part: $28,500. $11,400 on hold, change order CO-07 is not signed |
| Quartz Peak Mechanical | $60,230 | Approve. The extra roof steel is covered by signed CO-05 |
| Blue Heron Plumbing | $34,200 | Hold. General Liability expired on 2026-11-15, no workers' compensation |
| **Total** | **$134,330** | **$88,730 safe to pay, $45,600 on hold** |

If the PM says rough wiring is 60% done and not 70%, Harborline drops to $19,000.
If the PM approves the extra outlets although CO-07 is not signed, Harborline goes up to $39,900.

## Domain notes

- **Pay application**: monthly payment request. Usual US forms: AIA G702 (summary) and G703 (line detail). G703
  columns: item, description, scheduled value, billed before, this period, stored materials, total to date and
  percent, balance to finish, retainage. Use the same columns in our own layout, do not copy the forms.
- **Retainage**: share kept until the end of the job. California caps it at 5% on most private projects for contracts
  signed since 2026-01-01 (Civil Code 8811). That is why the demo uses 5%.
- **Change order**: signed addition to the contract, for extra work and its price.
- **Lien**: legal claim on the building by someone who was not paid.
- **Lien waiver**: signed by the party being paid, here the sub. It gives up the right to a lien for a payment.
  *Conditional*: valid once the payment is received, sent with the pay application. *Unconditional*: valid at once,
  signed after the payment was received. Each also has a final version, for the last payment of the job: not in v1.
  To check against a good source before coding.
- **COI**: certificate of insurance.

## Stack

- TypeScript, Next.js, React, Zod, Vitest, pnpm.
- Vercel AI SDK, `ToolLoopAgent`, with Claude (`claude-opus-5-6`). Reusable base for future agents.
- Procore sandbox, read through its API: contracts, change orders and past billing. The agent only gets tools that read.
- The November pay applications are PDFs from the subs, in `demo/pay-applications/`. Procore refuses a line for a change
  order that is not approved, so the PDF is where a sub can claim one. Same content as the AIA G702S and G703S forms, in
  our own layout.
- Later, not in v1: Vercel Workflows, to pause for days and resume; a cron schedule; a database.

Check the current AI SDK docs before writing: version 7 differs from older examples.

## coicheck

Separate project and repo: `selimbouasker/coi-check`. It reads a certificate and compares it with requirements.
Today, `POST /api/extract` takes page images and returns the values read, without the comparison. To add there: a
key-protected endpoint that takes page images and requirements, and returns the checks. Insurance requirements belong
to the subcontract, so this project sends them. The date to check against must be sent too.

## Drafts

`drafts/` was written inside coi-check, before the PM step and the lien waiver existed. Its imports (`@/rules`,
`@/email`) point to coi-check, so it does not compile here. Reuse, then delete.

- `erp/`: read-only ERP interface and the demo records. Missing: lien waivers.
- `payment/`: the rules that calculate what is safe to pay, the email, and their tests (12 passed in coi-check).
  Missing: progress from the PM, lien waivers.
- `certificates/`: the three certificates of insurance.
- `coicheck-mechanical-sample.patch`: how the `mechanical` certificate was drawn.

## Build order

1. Records and payment rules, with progress and lien waivers. Tests first.
2. coicheck endpoint.
3. The agent and its tools, then three real runs compared with the table above.
4. Screens: the run with live steps, the PM's tasks, the verdict.
5. Deployment, with a limit on usage.

## Open questions

- Does the PM see the percentage claimed by the sub before entering theirs? Default: yes.
- Does a missing or wrong lien waiver hold the whole payment? Default: yes.
- Where to keep the PM's answers without a database? Default: in the browser, for the demo.
