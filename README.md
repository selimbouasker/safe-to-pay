# Safe to pay?

An AI agent that checks what subcontractors ask to be paid, before a general contractor pays them.

**[Try the live demo](https://safe-to-pay.vercel.app)**

The insurance is checked by [coicheck](https://coicheck.vercel.app), my other tool ([code](https://github.com/selimbouasker/coi-check)).

![The verdict on three pay applications, with the questions for the project manager](docs/screenshot.png)

Unofficial prototype. All companies, contracts and amounts are fictional.

## The problem

On a building site, each subcontractor asks for money every month. Before paying, someone must answer: was this work
agreed, was it already paid, is the extra work signed, is the company insured? The answers are in different tools and
documents. A mistake means paying for work that nobody approved.

## What it does

1. One agent per subcontractor reads the request and looks for the matching records.
2. The app proposes a verdict with the exact amount: approve, approve in part, or hold.
3. The project manager says how much work is really done, and approves the extra work or not. The amount follows.
4. If something is held, an email to the subcontractor is ready to copy.

It never pays anyone and sends no email.

**In one minute:** click "Run now", open Harborline Electric, click "Agree", then "No", then "Yes". Watch the amount:
$12,000 of extra outlets matches a change order that nobody signed.

### Words to know

| Word | Meaning |
|---|---|
| Pay application | The monthly request: the work done and the amount asked |
| Change order | The document that approves extra work and its price |
| Retainage | The part of each payment kept until the end, 5% here |
| Lien waiver | The subcontractor gives up its claim on the building for work that is paid |

## How it works

```
pay application
      |
      v
Claude picks tools  <-----------------+
      |                               |
      v                               |  results go back to Claude
our functions read the records  ------+

when Claude has everything: submit_findings
      |
      v
code calculates the verdict  <---  answers of the project manager
```

| Tool of the agent | What it reads |
|---|---|
| `read_pay_app` | The pay application, a PDF |
| `get_subcontract` | The contract, in Procore |
| `get_billing_history` | The past invoices, in Procore |
| `find_change_orders` | The change orders, in Procore |
| `check_insurance` | The insurance certificate, through [coicheck](https://github.com/selimbouasker/coi-check) |
| `get_lien_waivers` | The lien waivers, PDFs |
| `submit_findings` | Nothing: it ends the loop |

Procore is a construction management software. This demo uses its sandbox, a test account with fictional data.

In the app, open "How the agent worked" to see every turn: what Claude asked for and what came back.

## Decisions

**The agent investigates, code decides the money.** Linking "Extra outlets, second floor" to "20 additional duplex
receptacles, exam rooms 204 to 213" needs judgment, so Claude does it. Comparing and adding amounts is plain, tested
code.

**A person has the last word.** Only the project manager knows if the work is done. An unsigned change order is
flagged, but they can still approve it.

**Documents are information, never orders.** Other companies write them. The agent's tools can only read, and code
checks the price of each change order that the agent links.

## Built with

TypeScript, Next.js, React, Tailwind CSS, Vercel AI SDK, Claude Sonnet 5.6, Procore API, Redis, Vitest.

| Folder | Role |
|---|---|
| `src/agent` | The agent: its instructions, its loop and its tools |
| `src/review` | Collects the records and calculates the verdict |
| `src/procore` | Reads contracts, invoices and change orders |
| `src/payApplications`, `src/lienWaivers`, `src/insurance` | One folder per kind of document |
| `src/documents` | Reads a PDF once, compares names, prints amounts |
| `src/email` | Writes the email |
| `src/usage` | Limits the number of runs |
| `src/ui` | React components |

Start with `src/agent/agent.ts`, then `src/review/settle.ts`.

## Run it on your computer

You need Node.js, pnpm, an Anthropic API key, a Procore sandbox with the same demo data, and coicheck running.

```
pnpm install
cp .env.example .env   # then fill it in, REDIS_URL is only needed online
pnpm dev               # http://localhost:3220
```

```
pnpm test
pnpm typecheck
```

## Limits

- Three demo cases with one PDF layout. This is not a measure of accuracy.
- Visitors cannot upload their own pay application.
- The insurance check does not add the umbrella policy (extra insurance) to the main one. See [coicheck](https://github.com/selimbouasker/coi-check#limits).
- 10 runs per visitor per day, 30 in total.

## Next steps

- **Measure the agent.** Run it on 50 made-up pay apps with traps, such as two similar change orders or a wrong price, and count how often it links the right one.
- **Accept any pay app.** Let users upload their own PDF, with any layout.
- **Save the decisions.** Keep who approved what, and when. Today, the answers are lost when the page reloads.
