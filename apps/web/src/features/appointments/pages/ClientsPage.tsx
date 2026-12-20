import { Field, Input } from '@mond-design-system/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AdminPage, QueryView } from '@/components/AdminPage/AdminPage';
import { formatDate } from '@/lib/date';
import { useUiLang } from '@/lib/i18n/useLang';
import { useBookingZone, useClients } from '../api/hooks';
import { filterClients } from '../lib/clients';
import { clientPath } from '../lib/paths';
import type { Client } from '../lib/types';
import styles from './ClientsPage.module.css';

function ClientRow({ client, timeZone }: { client: Client; timeZone: string }) {
  const { t } = useTranslation();
  const lang = useUiLang();
  const date = (iso: string | null) => (iso ? formatDate(iso, lang, timeZone) : t('admin.clients.none'));
  return (
    <li className={styles.row}>
      <Link to={clientPath(client.key)} className={styles.name}>
        {client.name}
      </Link>
      <span className={styles.contact}>{[client.email, client.phone].filter(Boolean).join(' · ')}</span>
      <dl className={styles.stats}>
        <div>
          <dt>{t('admin.clients.visits')}</dt>
          <dd>{client.visits}</dd>
        </div>
        <div>
          <dt>{t('admin.clients.noShows')}</dt>
          <dd>{client.noShows}</dd>
        </div>
        <div>
          <dt>{t('admin.clients.lastVisit')}</dt>
          <dd>{date(client.lastVisit)}</dd>
        </div>
        <div>
          <dt>{t('admin.clients.nextVisit')}</dt>
          <dd>{date(client.nextVisit)}</dd>
        </div>
      </dl>
    </li>
  );
}

export function ClientsPage() {
  const { t } = useTranslation();
  const clients = useClients();
  const zone = useBookingZone();
  const [query, setQuery] = useState('');

  return (
    <AdminPage title={t('admin.resource.clients')} intro={t('admin.clients.intro')}>
      <Field label={t('admin.clients.search')}>
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </Field>
      <QueryView query={clients}>
        {(all) => (
          <QueryView query={zone}>
            {(timeZone) => {
              if (all.length === 0) return <p className={styles.empty}>{t('admin.clients.empty')}</p>;
              const shown = filterClients(all, query);
              if (shown.length === 0) return <p className={styles.empty}>{t('admin.clients.noMatch')}</p>;
              return (
                <ul className={styles.list}>
                  {shown.map((c) => (
                    <ClientRow key={c.key} client={c} timeZone={timeZone} />
                  ))}
                </ul>
              );
            }}
          </QueryView>
        )}
      </QueryView>
    </AdminPage>
  );
}
