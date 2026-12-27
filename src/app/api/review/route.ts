import { PAY_APPLICATIONS } from "@/demo";
import type { ReviewEvent } from "@/review/events";
import { reviewPayApplication } from "@/review/reviewPayApplication";
import { refuseReview, usageCounter, visitorOf } from "@/usage/limit";

export const maxDuration = 120;

/** Reviews one pay application and streams each step to the page, one JSON per line. */
export async function POST(request: Request): Promise<Response> {
  const payAppId = new URL(request.url).searchParams.get("payApp");
  if (!payAppId || !PAY_APPLICATIONS.some(({ id }) => id === payAppId)) {
    return Response.json({ error: "Unknown pay application." }, { status: 404 });
  }
  try {
    const refusal = await refuseReview(visitorOf(request), new Date(), usageCounter());
    if (refusal) return Response.json({ error: refusal }, { status: 429 });
  } catch (error) {
    // If the runs cannot be counted, they do not start: each one costs money.
    console.error("The usage limit could not be checked", error);
    return Response.json({ error: "The demo is not available right now. Try again later." }, { status: 503 });
  }
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: ReviewEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        send({ type: "review", review: await reviewPayApplication(payAppId, send) });
      } catch (error) {
        console.error(`Review of ${payAppId} failed`, error);
        send({ type: "error", message: "The review stopped before the end. Try again." });
      }
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
