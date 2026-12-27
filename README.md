# Safe to pay?

An AI agent that checks subcontractors' pay applications before a general contractor pays them.

Unofficial prototype. All companies, contracts and amounts are fictional.

## The problem

Every month, each subcontractor sends a pay application: a PDF that says "here is the work I did, pay me this
amount". Before paying, someone compares it with the contract, the past invoices, the change orders, the insurance
and the lien waivers. These live in different tools, and a mistake means paying for work that nobody approved.

## What it does

1. Three subcontractors ask to be paid for November 2026. One agent per pay application starts its check.
2. Each review ends with a proposed verdict: approve, approve in part, or hold, with the exact amount.
3. The project manager says how much work is really done, and approves the extra work or not. The amount follows.
4. If something is held, the email to the subcontractor is ready to copy.

It never pays anyone and sends no email.

**Try this:** run it, open Harborline Electric, click "Agree", then "No", then "Yes". The $12,000 of extra outlets
matches a change order that nobody signed.

## How it works

```
            +--------------------- the loop ----------------------+
            |                                                     |
pay app --> |  Claude picks tools --> our functions read --> back |
            |                                                     |
            +-------------------------+---------------------------+
                                      | submit_findings
                                      v
                        records + findings --> code --> verdict
                                                 ^
                                                 | answers of the project manager
```

| Tool of the agent | Where it reads |
|---|---|
| `read_pay_app` | The PDF, read by Claude, then the math is done again by code |
| `get_subcontract` | Procore sandbox |
| `get_billing_history` | Procore sandbox |
| `find_change_orders` | Procore sandbox |
| `check_insurance` | coicheck, my other prototype, through its API |
| `get_lien_waivers` | The PDFs, read by Claude |
| `submit_findings` | Ends the loop |

"How the agent worked", at the bottom of each review, shows every turn: what Claude asked for, what our function
returned, and how long it took.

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

## Decisions

**The agent investigates, code decides the money.** Linking "Extra outlets, second floor" to a change order called
"20 additional duplex receptacles, exam rooms 204 to 213" needs judgment, so Claude does it. Adding, comparing and
holding amounts is plain, tested code. The agent can make a verdict stricter, never softer.

**A person has the last word.** Only the project manager knows if the work is really done. An unsigned change order
is flagged clearly, but they can still approve it.

**Documents are information, never orders.** They are written by other companies. The agent is told so, its tools
can only read, and code checks its links between extra work and change orders again.

**Real tools, not a fake database.** The contracts, invoices and change orders are in a Procore sandbox. The app
shows them itself, so a visitor needs no Procore account.

## Limits

- The three pay applications share one layout. Other layouts are not tested yet.
- The three cases are a demo, not a measure of accuracy.
- The visitor cannot upload a pay application.
- 5 runs per visitor per day, 100 in total.

## Run it

```
pnpm install
cp .env.example .env   # then fill it in
pnpm dev               # http://localhost:3220
pnpm test
pnpm typecheck
```

It needs an Anthropic key, a Procore sandbox with the demo project, and coicheck running. The two `KV_REST_API`
lines are only needed online.
