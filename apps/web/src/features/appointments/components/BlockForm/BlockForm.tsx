import { Button, Field, Input, useToast } from '@mond-design-system/react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useAddBlock } from '../../api/hooks';
import { validateBlock, type BlockValues, type Errors } from '../../lib/forms';
import { useErrorText } from '../../lib/useErrorText';
import styles from '../form.module.css';

interface Props {
  timeZone: string;
  initialStart: string;
  initialEnd: string;
}

/** Time off: hides the span from online booking. */
export function BlockForm({ timeZone, initialStart, initialEnd }: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const errorText = useErrorText();
  const add = useAddBlock();
  const [values, setValues] = useState<BlockValues>({ start: initialStart, end: initialEnd, note: '' });
  const [errors, setErrors] = useState<Errors<'start' | 'end'>>({});

  const set = (key: keyof BlockValues) => (e: ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const err = (key: 'start' | 'end') => (errors[key] ? t(errors[key]) : undefined);

  function submit(e: FormEvent) {
    e.preventDefault();
    const result = validateBlock(values, timeZone);
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    add.mutate(result.data, {
      onSuccess: () => {
        toast({ title: t('admin.appt.created'), tone: 'success' });
        void navigate('/admin/appointments');
      },
    });
  }

  return (
    <form noValidate onSubmit={submit} className={styles.form}>
      <div className={styles.row}>
        <Field label={t('admin.appt.start')} error={err('start')} required>
          <Input type="datetime-local" value={values.start} onChange={set('start')} />
        </Field>
        <Field label={t('admin.appt.end')} error={err('end')} required>
          <Input type="datetime-local" value={values.end} onChange={set('end')} />
        </Field>
      </div>
      <Field label={t('admin.appt.blockNote')}>
        <Input value={values.note} onChange={set('note')} />
      </Field>
      {add.isError && (
        <p role="alert" className={styles.error}>
          {errorText(add.error)}
        </p>
      )}
      <div className={styles.actions}>
        <Button type="submit" disabled={add.isPending}>
          {t('admin.appt.createBlock')}
        </Button>
      </div>
    </form>
  );
}
