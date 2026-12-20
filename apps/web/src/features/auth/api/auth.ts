import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { getSupabase } from '@/lib/supabase';

export async function signIn({ email, password }: { email: string; password: string }): Promise<void> {
  const { error } = await getSupabase().auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
}

export async function signOut(): Promise<void> {
  const { error } = await getSupabase().auth.signOut();
  if (error) throw new Error(error.message);
}

/** Session state flows from onAuthStateChange (lib/session). Sign out drops admin data from the cache. */
export const useSignIn = () => useMutation({ mutationFn: signIn });

export function useSignOut() {
  const client = useQueryClient();
  return useMutation({ mutationFn: signOut, onSuccess: () => client.removeQueries({ queryKey: queryKeys.admin.all }) });
}
