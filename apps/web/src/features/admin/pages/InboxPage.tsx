import { Button, ConfirmDialog, cx } from '@mond-design-system/react';
import { Mail, MailOpen, Reply, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMessages, useRemoveMessage, useSetRead, type Message } from '../api/inbox';
import { AdminPage, QueryView } from '@/components/AdminPage/AdminPage';
import styles from './InboxPage.module.css';

export function InboxPage() {
  const { t, i18n } = useTranslation();
  const messages = useMessages();
  const setRead = useSetRead();
  const remove = useRemoveMessage();
  const [doomed, setDoomed] = useState<Message | null>(null);
  const when = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <AdminPage title={t('admin.resource.inbox')}>
      <QueryView query={messages}>
        {(all) =>
          all.length === 0 ? (
            <p>{t('admin.inbox.empty')}</p>
          ) : (
            <ul className={styles.list}>
              {all.map((m) => (
                <li key={m.id} className={cx(styles.item, !m.read && styles.unread)}>
                  <header className={styles.head}>
                    <strong>{m.name}</strong>
                    {!m.read && <span className={styles.badge}>{t('admin.inbox.unread')}</span>}
                    <time className={styles.time} dateTime={m.created_at}>
                      {when.format(new Date(m.created_at))}
                    </time>
                  </header>
                  <p className={styles.meta}>
                    <a href={`mailto:${m.email}`}>{m.email}</a>
                    {m.phone && <> · <a href={`tel:${m.phone}`}>{m.phone}</a></>}
                  </p>
                  <p className={styles.body}>{m.message}</p>
                  <div className={styles.actions}>
                    <Button
                      size="sm"
                      variant="ghost"
                      iconLeft={m.read ? <Mail aria-hidden="true" size={16} /> : <MailOpen aria-hidden="true" size={16} />}
                      disabled={setRead.isPending}
                      onClick={() => setRead.mutate({ id: m.id, read: !m.read })}
                    >
                      {t(m.read ? 'admin.action.markUnread' : 'admin.action.markRead')}
                    </Button>
                    <Button
                      as="a"
                      href={`mailto:${m.email}`}
                      size="sm"
                      variant="ghost"
                      iconLeft={<Reply aria-hidden="true" size={16} />}
                    >
                      {t('admin.action.reply')}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      iconLeft={<Trash2 aria-hidden="true" size={16} />}
                      onClick={() => setDoomed(m)}
                    >
                      {t('admin.action.delete')}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
      {setRead.isError && (
        <p role="alert" className={styles.error}>
          {t('admin.error.saveFailed', { message: setRead.error.message })}
        </p>
      )}
      <ConfirmDialog
        target={doomed}
        onClose={() => setDoomed(null)}
        onConfirm={(m) => remove.mutateAsync(m.id)}
        title={t('admin.inbox.deleteTitle')}
        description={t('admin.confirm.deleteBody')}
        confirmLabel={t('admin.action.delete')}
        cancelLabel={t('admin.action.cancel')}
        tone="danger"
        errorMessage={(message) => t('admin.error.saveFailed', { message })}
      />
    </AdminPage>
  );
}
