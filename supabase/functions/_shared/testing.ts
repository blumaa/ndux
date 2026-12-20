// Test doubles: scripted fetch + recording Db. Offline only.
import type { Db, DbResult } from "./db.ts";
import type { CalendarProvider } from "./calendar/provider.ts";

export type Call = { method: string; url: URL; headers: Headers; body: string };
type Reply = { status?: number; json?: unknown; text?: string };
type Route = (call: Call) => Reply | undefined;

// Each route consumed in order; first route returning a reply wins. Unmatched call throws.
export function scriptedFetch(routes: Route[]) {
  const calls: Call[] = [];
  const queue = [...routes];
  const fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const req = new Request(input, init);
    const call = { method: req.method, url: new URL(req.url), headers: req.headers, body: await req.text() };
    calls.push(call);
    for (let i = 0; i < queue.length; i++) {
      const r = queue[i](call);
      if (r) {
        queue.splice(i, 1);
        const body = r.json !== undefined ? JSON.stringify(r.json) : (r.text ?? "");
        return new Response(r.status === 204 ? null : body, { status: r.status ?? 200 });
      }
    }
    throw new Error(`unexpected fetch ${call.method} ${call.url}`);
  };
  return { fetch: fetch as typeof globalThis.fetch, calls, pending: () => queue.length };
}

export const on = (method: string, pathIncludes: string, reply: Reply): Route => (c) =>
  c.method === method && c.url.href.includes(pathIncludes) ? reply : undefined;

export type RpcCall = { fn: string; args: Record<string, unknown> };

// Db fake: handler per rpc name; records calls.
export function fakeDb(handlers: Record<string, (args: Record<string, unknown>) => DbResult>) {
  const calls: RpcCall[] = [];
  const db: Db = {
    rpc<T>(fn: string, args: Record<string, unknown> = {}) {
      calls.push({ fn, args });
      const h = handlers[fn];
      const r: DbResult = h ? h(args) : { data: null, error: { message: `no fake for ${fn}` } };
      return Promise.resolve(r as DbResult<T>);
    },
  };
  return { db, calls, named: (fn: string) => calls.filter((c) => c.fn === fn) };
}

export const ok = (data: unknown = null): DbResult => ({ data, error: null });
export const fail = (message: string, code?: string): DbResult => ({ data: null, error: { message, code } });

// CalendarProvider fake: override only what a test needs; rest throws.
export function fakeProvider(over: Partial<CalendarProvider>): CalendarProvider {
  const no = (name: string) => () => Promise.reject(new Error(`unexpected provider.${name}`));
  return {
    upsertEvent: no("upsertEvent"),
    deleteEvent: no("deleteEvent"),
    listChanges: no("listChanges"),
    watch: no("watch"),
    stop: no("stop"),
    ...over,
  };
}

export const connectedState = (over: Record<string, unknown> = {}) => [{
  calendar_id: "primary",
  status: "connected",
  sync_token: "tok1",
  channel_id: "ch-old",
  channel_resource_id: "res-old",
  channel_expires_at: null,
  last_synced_at: null,
  ...over,
}];
