import { vi } from 'vitest';

type Handler = (...args: never[]) => void;

/** In-memory stand-in for the Socket.IO client used by `@game/client-core`. */
class FakeSocket {
  id: string | undefined = 'me';
  connected = true;
  active = true;
  readonly emit = vi.fn<(event: string, ...args: unknown[]) => void>();
  readonly emitWithAck =
    vi.fn<(event: string, payload: unknown) => Promise<unknown>>();
  readonly connect = vi.fn<() => void>();
  readonly disconnect = vi.fn<() => void>();
  readonly volatile = {
    timeout: () => ({ emitWithAck: this.emitWithAck }),
  };
  private readonly handlers = new Map<string, Set<Handler>>();

  on(event: string, handler: Handler): void {
    const handlers = this.handlers.get(event) ?? new Set();
    this.handlers.set(event, handlers.add(handler));
  }

  off(event: string, handler: Handler): void {
    this.handlers.get(event)?.delete(handler);
  }

  listenerCount(event: string): number {
    return this.handlers.get(event)?.size ?? 0;
  }

  /** Deliver an event as if the server had sent it. */
  receive(event: string, ...args: unknown[]): void {
    for (const handler of [...(this.handlers.get(event) ?? [])]) {
      (handler as (...args: unknown[]) => void)(...args);
    }
  }

  /** Payloads emitted for an event, oldest first. */
  sent(event: string): unknown[] {
    return this.emit.mock.calls
      .filter(([name]) => name === event)
      .map(([, payload]) => payload);
  }

  /** Answer the latest emit of an event through its ack callback. */
  acknowledge(event: string, response: unknown): void {
    const call = this.emit.mock.calls.findLast(([name]) => name === event);
    const ack = call?.at(-1);
    if (typeof ack !== 'function') throw new Error(`No ack for "${event}"`);
    (ack as (response: unknown) => void)(response);
  }

  reset(): void {
    this.id = 'me';
    this.connected = true;
    this.active = true;
    this.handlers.clear();
    this.emit.mockReset();
    this.emitWithAck.mockReset();
    this.connect.mockReset();
    this.disconnect.mockReset();
  }
}

export const fakeSocket = new FakeSocket();
