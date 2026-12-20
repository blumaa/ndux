import * as z from 'zod/mini';

// Schema = any zod 4 schema (mini or classic both extend core $ZodType).
type Schema<T> = z.core.$ZodType<T>;
import { env } from './env';

// Public reads + anon RPCs over plain fetch: keeps supabase-js (auth, storage) out of the public bundle.
// New sb_publishable keys are not JWTs: send in `apikey` only, never as Bearer (Supabase API keys guide).

/** App error codes raised by our SQL / Edge Functions as the message text (snake_case). */
const APP_CODE = /^[a-z][a-z_]+$/;

export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message?: string,
  ) {
    super(message ?? code);
    this.name = 'ApiError';
  }
}

type ErrorBody = { code?: string; message?: string; error?: string };

async function toError(res: Response): Promise<ApiError> {
  const body = (await res.json().catch(() => ({}))) as ErrorBody;
  const text = body.error ?? body.message ?? '';
  const code = APP_CODE.test(text) ? text : (body.code ?? `http_${res.status}`);
  return new ApiError(code, res.status, text || undefined);
}

async function post<T>(url: string, body: unknown, schema: Schema<T>, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { apikey: env.supabaseKey, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch (cause) {
    if (signal?.aborted) throw cause;
    throw new ApiError('network', 0, cause instanceof Error ? cause.message : undefined);
  }
  if (!res.ok) throw await toError(res);
  // PostgREST answers a void function with 204 No Content: no body to parse.
  const payload: unknown = res.status === 204 ? null : await res.json();
  const parsed = z.safeParse(schema, payload);
  if (!parsed.success) throw new ApiError('bad_response', res.status, parsed.error.message);
  return parsed.data;
}

export function rpc<T>(fn: string, args: Record<string, unknown>, schema: Schema<T>, signal?: AbortSignal) {
  return post(`${env.supabaseUrl}/rest/v1/rpc/${fn}`, args, schema, signal);
}

export function callFunction<T>(name: string, body: unknown, schema: Schema<T>, signal?: AbortSignal) {
  return post(`${env.supabaseUrl}/functions/v1/${name}`, body, schema, signal);
}

/** Static JSON under /public (demo mode). Same error contract as rpc. */
export async function getStatic<T>(path: string, schema: Schema<T>, signal?: AbortSignal): Promise<T> {
  const res = await fetch(path, { signal }).catch((cause: unknown) => {
    throw new ApiError('network', 0, cause instanceof Error ? cause.message : undefined);
  });
  if (!res.ok) throw new ApiError(`http_${res.status}`, res.status);
  const parsed = z.safeParse(schema, await res.json());
  if (!parsed.success) throw new ApiError('bad_response', res.status, parsed.error.message);
  return parsed.data;
}
