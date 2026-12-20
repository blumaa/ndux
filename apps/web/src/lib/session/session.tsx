import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { getSupabase } from '../supabase';
import type { SessionState } from './decideGate';

const SessionContext = createContext<SessionState | null>(null);

/* onAuthStateChange fires INITIAL_SESSION on subscribe, then every sign in/out.
   Supabase docs: never await other supabase calls inside the callback (auth lock deadlock),
   so the callback only stores the user; is_admin runs in a separate effect. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<{ id: string; email?: string } | null | undefined>(undefined);
  const [admin, setAdmin] = useState<{ id: string; isAdmin: boolean } | null>(null);
  const [failure, setFailure] = useState<Error | null>(null);

  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      setUser(session ? { id: session.user.id, email: session.user.email } : null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    let live = true;
    void getSupabase()
      .rpc('is_admin')
      .then(({ data, error }) => {
        if (!live) return;
        if (error) setFailure(new Error(`is_admin: ${error.message}`));
        else setAdmin({ id: user.id, isAdmin: data === true });
      });
    return () => {
      live = false;
    };
  }, [user]);

  if (failure) throw failure; // route errorElement shows it; never mistake an outage for "not admin"

  let state: SessionState;
  if (user === undefined) state = { status: 'loading' };
  else if (user === null) state = { status: 'signedOut' };
  else if (admin?.id !== user.id) state = { status: 'loading' };
  else state = { status: 'signedIn', isAdmin: admin.isAdmin, email: user.email };

  return <SessionContext value={state}>{children}</SessionContext>;
}

export function useSession(): SessionState {
  const state = use(SessionContext);
  if (!state) throw new Error('useSession outside SessionProvider');
  return state;
}
