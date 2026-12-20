import { Button, ConfirmDialog, useToast } from '@mond-design-system/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSetStatus } from '../../api/hooks';
import type { Status } from '../../lib/types';
import { useErrorText } from '../../lib/useErrorText';
import styles from '../form.module.css';

/** Booked: complete, no-show, cancel. Otherwise: restore (refused if the time is taken now). */
export function StatusActions({ id, status }: { id: string; status: Status }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const errorText = useErrorText();
  const set = useSetStatus();
  const [cancelling, setCancelling] = useState<string | null>(null);

  const to = (next: Status) =>
    set.mutate({ id, status: next }, { onSuccess: () => toast({ title: t('admin.appt.statusSaved'), tone: 'success' }) });

  return (
    <>
      <div className={styles.actions}>
        {status === 'confirmed' ? (
          <>
            <Button variant="secondary" disabled={set.isPending} onClick={() => to('completed')}>
              {t('admin.appt.markCompleted')}
            </Button>
            <Button variant="secondary" disabled={set.isPending} onClick={() => to('no_show')}>
              {t('admin.appt.markNoShow')}
            </Button>
            <Button variant="ghost" disabled={set.isPending} onClick={() => setCancelling(id)}>
              {t('admin.appt.cancel')}
            </Button>
          </>
        ) : (
          <Button variant="secondary" disabled={set.isPending} onClick={() => to('confirmed')}>
            {t('admin.appt.markConfirmed')}
          </Button>
        )}
      </div>
      {set.isError && (
        <p role="alert" className={styles.error}>
          {errorText(set.error)}
        </p>
      )}
      <ConfirmDialog
        target={cancelling}
        onClose={() => setCancelling(null)}
        onConfirm={(target) => set.mutateAsync({ id: target, status: 'cancelled' })}
        title={t('admin.appt.cancelTitle')}
        description={t('admin.appt.cancelBody')}
        confirmLabel={t('admin.appt.cancel')}
        cancelLabel={t('admin.appt.keep')}
        tone="danger"
        errorMessage={(message) => errorText(new Error(message))}
      />
    </>
  );
}
