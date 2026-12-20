/** Post-login target: only same-origin admin paths. Blocks open redirects (`//evil.com`, `https://…`). */
export function safeNext(next: string | null): string {
  if (!next || !next.startsWith('/admin') || next.startsWith('//')) return '/admin';
  return next;
}
