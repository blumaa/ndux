import { Button, Field, Heading, Textarea, useToast } from '@mond-design-system/react';
import { ArrowLeft } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { AdminPage, QueryView } from '@/components/AdminPage/AdminPage';
import { ButtonLink } from '@/components/ButtonLink/ButtonLink';
import { useBookingZone, useClients, useHistory, useSaveClientNote } from '../api/hooks';
import { HistoryList } from '../components/HistoryList/HistoryList';
import type { Client } from '../lib/types';
import { useErrorText } from '../lib/useErrorText';
import styles from './ClientPage.module.css';

function NoteForm({ client }: { client: Client }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const errorText = useErrorText();
  const save = useSaveClientNote();
  const [note, setNote] = useState(client.note);

  function submit(e: FormEvent) {
    e.preventDefault();
    save.mutate({ key: client.key, note }, { onSuccess: () => toast({ title: t('admin.clients.noteSaved'), tone: 'success' }) });
  }

  return (
    <form onSubmit={submit} className={styles.note}>
      <Field label={t('admin.clients.note')} hint={t('admin.clients.noteHint')}>
        <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      {save.isError && (
        <p role="alert" className={styles.error}>
          {errorText(save.error)}
        </p>
      )}
      <div>
        <Button type="submit" disabled={save.isPending}>
          {t('admin.action.save')}
        </Button>
      </div>
    </form>
  );
}

function Visits({ clientKey }: { clientKey: string }) {
  const history = useHistory(clientKey);
  const zone = useBookingZone();
  return (
    <QueryView query={zone}>
      {(timeZone) => <QueryView query={history}>{(items) => <HistoryList items={items} timeZone={timeZone} />}</QueryView>}
    </QueryView>
  );
}

/** One client: contact, private note, every booking. Clients are derived from bookings, so the list query is the source. */
export function ClientPage() {
  const { t } = useTranslation();
  const { key = '' } = useParams();
  const clients = useClients();
  const client = clients.data?.find((c) => c.key === key);

  return (
    <AdminPage
      title={client?.name ?? t('admin.resource.clients')}
      back={
        <ButtonLink to="/admin/clients" variant="ghost" size="sm" iconLeft={<ArrowLeft aria-hidden="true" size={16} />}>
          {t('admin.resource.clients')}
        </ButtonLink>
      }
    >
      <QueryView query={clients}>
        {(all) => {
          const found = all.find((c) => c.key === key);
          if (!found)
            return (
              <p role="alert" className={styles.error}>
                {t('admin.clients.notFound')}
              </p>
            );
          return (
            <>
              <p className={styles.contact}>
                {found.email && <a href={`mailto:${found.email}`}>{found.email}</a>}
                {found.phone && <a href={`tel:${found.phone}`}>{found.phone}</a>}
              </p>
              <NoteForm client={found} />
              <section className={styles.section}>
                <Heading level={2}>{t('admin.appt.history')}</Heading>
                <Visits clientKey={found.key} />
              </section>
            </>
          );
        }}
      </QueryView>
    </AdminPage>
  );
}
