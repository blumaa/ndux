import type { Client } from './types';

/** Case-insensitive match on name, email or phone digits. Blank query keeps all. */
export function filterClients(clients: Client[], query: string): Client[] {
  const q = query.trim().toLowerCase();
  if (!q) return clients;
  return clients.filter((c) => [c.name, c.email, c.phone].some((v) => v.toLowerCase().includes(q)));
}
