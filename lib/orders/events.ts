import { EventEmitter } from "node:events";
import { Client } from "pg";

/**
 * Tells the Sales panel the moment a store's orders change.
 * PostgreSQL carries the message (NOTIFY), so it works across several server processes.
 * One listening connection is shared by every open Sales panel.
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
      if (message.channel === CHANNEL && message.payload) state.emitter.emit("change", message.payload);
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

/** Calls `onChange` whenever the store's orders change. Returns a function that stops listening. */
export function watchOrders(tenantId: string, onChange: () => void): () => void {
  const listener = (id: string) => id === tenantId && onChange();
  state.emitter.on("change", listener);
  void connect();
  return () => {
    state.emitter.off("change", listener);
  };
}

export const ORDER_CHANNEL = CHANNEL;
