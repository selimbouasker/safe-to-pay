import type { Settlement } from "@/review/settle";

export const VERDICT_COLOR: Record<Settlement["verdict"], string> = {
  Approve: "text-met",
  "Approve in part": "text-warning",
  Hold: "text-problem",
};
