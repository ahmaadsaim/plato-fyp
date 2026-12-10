import { getTrackedOrder } from "@/lib/orders/track";
import { watchOrder } from "@/lib/orders/events";

export const dynamic = "force-dynamic";

/** A live line to the customer's tracking page: sends "changed" whenever the restaurant updates this order. */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const order = await getTrackedOrder(token);
  if (!order) return new Response("Not found", { status: 404 });

  const encoder = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          stop();
        }
      };
      send("retry: 3000\n\ndata: ready\n\n");
      const unwatch = watchOrder(order.id, () => send("data: changed\n\n"));
      const beat = setInterval(() => send(": keep-alive\n\n"), 25000);
      stop = () => {
        clearInterval(beat);
        unwatch();
        try {
          controller.close();
        } catch {}
      };
      request.signal.addEventListener("abort", stop);
    },
    cancel() {
      stop();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" },
  });
}
