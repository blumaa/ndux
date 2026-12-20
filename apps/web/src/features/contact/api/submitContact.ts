import { useMutation } from '@tanstack/react-query';
import * as z from 'zod/mini';
import { rpc } from '@/lib/rest';

export interface ContactInput {
  name: string;
  email: string;
  phone: string;
  message: string;
  /** Honeypot: hidden from people, bots fill it; server drops the message. */
  website: string;
}

export function submitContact(input: ContactInput) {
  return rpc(
    'submit_contact',
    { p_name: input.name, p_email: input.email, p_phone: input.phone, p_message: input.message, p_website: input.website },
    z.null(),
  );
}

export function useSubmitContact() {
  return useMutation({ mutationFn: submitContact });
}
