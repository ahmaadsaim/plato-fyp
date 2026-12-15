import { getCurrentUser } from "@/lib/auth";
import { getStoreForPanel } from "@/lib/access/store";
import { watchOrders } from "@/lib/orders/events";

export const dynamic = "force-dynamic";

/** A live line to the Sales, Orders and Kitchen panels: sends "changed" whenever the store gets or updates an order. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const slug = new URL(request.url).searchParams.get("slug") ?? "";
  const open = () => getStoreForPanel(slug, user.id, "sales", "orders", "kds");
  const tenant = await open();
  if (!tenant) return new Response("Not found", { status: 404 });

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
      const unwatch = watchOrders(tenant.id, () => send("data: changed\n\n"));
      // A comment now and then keeps proxies from closing a quiet connection.
      // The line stays open for hours, so it also checks that the person may still listen.
      const beat = setInterval(async () => {
        if (await open()) send(": keep-alive\n\n");
        else stop();
      }, 25000);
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
