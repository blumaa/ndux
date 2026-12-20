// Supabase Edge Runtime global: keeps isolate alive for background work after the response.
type EdgeRuntimeGlobal = { waitUntil(p: Promise<unknown>): void };

export function background(p: Promise<unknown>): void {
  const rt = (globalThis as { EdgeRuntime?: EdgeRuntimeGlobal }).EdgeRuntime;
  if (rt) rt.waitUntil(p);
  else void p; // plain Deno (local): promise still runs
}
