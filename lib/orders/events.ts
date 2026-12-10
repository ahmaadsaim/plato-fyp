import { EventEmitter } from "node:events";
import { Client } from "pg";

/**
 * Tells open pages the moment an order changes: the owner's Sales panel and the customer's
 * tracking page. PostgreSQL carries the message (NOTIFY), so it works across several server
 * processes. One listening connection is shared by every open page.
 */
const CHANNEL = "plato_orders";

const globalForEvents = globalThis as unknown as {
  __platoOrderEvents?: { emitter: EventEmitter; client: Client | null; connecting: boolean };
};

const state = (globalForEvents.__platoOrderEvents ??= { emitter: new EventEmitter().setMaxListeners(0), client: null, connecting: false });

async function connect() {
  if (state.client || state.connecting || !process.env.DATABASE_URL) return;
  state.connecting = true;
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  const lost = () => {
    if (state.client === client) state.client = null;
    client.removeAllListeners();
    client.end().catch(() => {});
    // Try again shortly while anyone is still watching.
    if (state.emitter.listenerCount("change") > 0) setTimeout(connect, 3000);
  };
  try {
    client.on("error", lost);
    client.on("end", lost);
    client.on("notification", (message) => {
      if (message.channel !== CHANNEL || !message.payload) return;
      // "<store id>:<order id>"
      const [tenantId, orderId] = message.payload.split(":");
      state.emitter.emit("change", tenantId, orderId);
    });
    await client.connect();
    await client.query(`LISTEN ${CHANNEL}`);
    state.client = client;
  } catch {
    lost();
  } finally {
    state.connecting = false;
  }
}

function watch(matches: (tenantId: string, orderId: string) => boolean, onChange: () => void) {
  const listener = (tenantId: string, orderId: string) => matches(tenantId, orderId) && onChange();
  state.emitter.on("change", listener);
  void connect();
  return () => {
    state.emitter.off("change", listener);
  };
}

/** Calls `onChange` whenever any order of the store changes. Returns a function that stops listening. */
export const watchOrders = (tenantId: string, onChange: () => void) => watch((t) => t === tenantId, onChange);

/** Calls `onChange` whenever this one order changes. */
export const watchOrder = (orderId: string, onChange: () => void) => watch((_t, o) => o === orderId, onChange);

export const ORDER_CHANNEL = CHANNEL;
