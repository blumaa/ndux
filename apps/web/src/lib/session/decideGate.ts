export type SessionState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; isAdmin: boolean; email?: string };

export type Gate = 'wait' | 'login' | 'denied' | 'allow';

/** Pure: what an admin-only screen does for this session. UI hint only; RLS is the real guard. */
export function decideGate(session: SessionState): Gate {
  if (session.status === 'loading') return 'wait';
  if (session.status === 'signedOut') return 'login';
  return session.isAdmin ? 'allow' : 'denied';
}
