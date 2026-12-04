import { AsyncLocalStorage } from "node:async_hooks";
import { subscribe } from "node:diagnostics_channel";
import type { Socket } from "node:net";

// Next's Web Request does not expose its TCP peer. Node emits this event immediately
// before dispatching the IncomingMessage; no HTTP field supplies this value.
const key = Symbol.for("sophomores.http-socket-peer");
const registry = globalThis as typeof globalThis & { [key]?: AsyncLocalStorage<string | null> };

export function captureSocketPeers(): void {
  if (registry[key]) return;
  const storage = new AsyncLocalStorage<string | null>();
  registry[key] = storage;
  subscribe("http.server.request.start", (event) => {
    const { socket } = event as { socket: Socket };
    storage.enterWith(socket.remoteAddress ?? null);
  });
}

export function socketPeer(): string | null {
  return registry[key]?.getStore() ?? null;
}
