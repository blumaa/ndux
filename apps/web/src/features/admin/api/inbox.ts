import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { getSupabase } from '@/lib/supabase';

export interface Message {
  id: string;
  created_at: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  read: boolean;
}

export async function listMessages(): Promise<Message[]> {
  const { data, error } = await getSupabase()
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data as Message[];
}

export async function setRead(id: string, read: boolean): Promise<void> {
  const { error } = await getSupabase().from('contact_messages').update({ read }).eq('id', id).select().single();
  if (error) throw new Error(error.message);
}

export async function removeMessage(id: string): Promise<void> {
  const { error } = await getSupabase().from('contact_messages').delete().eq('id', id).select().single();
  if (error) throw new Error(error.message);
}

export const unreadCount = (messages: readonly Message[]) => messages.filter((m) => !m.read).length;

export function useMessages() {
  return useQuery({ queryKey: queryKeys.admin.inbox, queryFn: listMessages });
}

function useInboxMutation<T>(fn: (arg: T) => Promise<void>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.admin.inbox }) });
}

export const useSetRead = () => useInboxMutation(({ id, read }: { id: string; read: boolean }) => setRead(id, read));
export const useRemoveMessage = () => useInboxMutation(removeMessage);
