import { Button, Field, Input, useToast } from '@mond-design-system/react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { fromWallInput, toWallInput } from '@/lib/date';
import { useMoveAppointment } from '../../api/hooks';
import { useErrorText } from '../../lib/useErrorText';
import styles from '../form.module.css';

/** Same RPC as calendar drag: the database refuses overlaps. */
export function MoveForm({ id, start, timeZone }: { id: string; start: string; timeZone: string }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const errorText = useErrorText();
  const move = useMoveAppointment();
  const [value, setValue] = useState(() => toWallInput(start, timeZone));
  const [invalid, setInvalid] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    const next = fromWallInput(value, timeZone);
    setInvalid(!next);
    if (next) move.mutate({ id, start: next }, { onSuccess: () => toast({ title: t('admin.appt.moved'), tone: 'success' }) });
  }

  return (
    <form noValidate onSubmit={submit} className={styles.form}>
      <div className={styles.actions}>
        <Field label={t('admin.appt.moveTo')} error={invalid ? t('admin.error.required') : undefined}>
          <Input type="datetime-local" value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
      </div>
      {move.isError && (
        <p role="alert" className={styles.error}>
          {errorText(move.error)}
        </p>
      )}
      <div className={styles.actions}>
        <Button type="submit" variant="secondary" disabled={move.isPending}>
          {t('admin.appt.move')}
        </Button>
      </div>
    </form>
  );
}
