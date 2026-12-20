// Narrow DB port: every server write is a SECURITY DEFINER RPC. Real impl wraps supabase-js (client.ts).
export type DbError = { message: string; code?: string; details?: string; hint?: string };
export type DbResult<T = unknown> = { data: T | null; error: DbError | null };

export interface Db {
  rpc<T = unknown>(fn: string, args?: Record<string, unknown>): Promise<DbResult<T>>;
}

export class DbCallError extends Error {
  constructor(readonly fn: string, readonly error: DbError) {
    super(`${fn}: ${error.message}`);
    this.name = "DbCallError";
  }
}

// Throwing variant for internal calls where any error is a bug/outage.
export async function call<T = unknown>(db: Db, fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc<T>(fn, args);
  if (error) throw new DbCallError(fn, error);
  return data as T;
}
