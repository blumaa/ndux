import { Button, Field, Input, Select, Textarea, useToast } from '@mond-design-system/react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { QueryView } from '@/components/AdminPage/AdminPage';
import { useUiLang } from '@/lib/i18n/useLang';
import { localize } from '@/lib/localize';
import { useBookableServices, useCreateAppointment } from '../../api/hooks';
import { validateAppointment, type AppointmentValues, type Errors } from '../../lib/forms';
import { useErrorText } from '../../lib/useErrorText';
import styles from '../form.module.css';

type Key = keyof AppointmentValues;

/** Manual booking. Admin skips opening hours; overlap is still refused by the database. */
export function AppointmentForm({ timeZone, initialStart }: { timeZone: string; initialStart: string }) {
  const { t } = useTranslation();
  const lang = useUiLang();
  const navigate = useNavigate();
  const { toast } = useToast();
  const errorText = useErrorText();
  const services = useBookableServices();
  const create = useCreateAppointment();
  const [values, setValues] = useState<AppointmentValues>({ serviceId: '', start: initialStart, name: '', email: '', phone: '', notes: '' });
  const [errors, setErrors] = useState<Errors<Key>>({});

  const set = (key: Key) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));
  const err = (key: Key) => (errors[key] ? t(errors[key]) : undefined);

  function submit(e: FormEvent) {
    e.preventDefault();
    const result = validateAppointment(values, timeZone);
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    create.mutate(result.data, {
      onSuccess: (id) => {
        toast({ title: t('admin.appt.created'), tone: 'success' });
        void navigate(`/admin/appointments/${id}`);
      },
    });
  }

  return (
    <QueryView query={services}>
      {(list) => (
        <form noValidate onSubmit={submit} className={styles.form}>
          <div className={styles.row}>
            <Field label={t('admin.appt.service')} error={err('serviceId')} required>
              <Select value={values.serviceId} onChange={set('serviceId')}>
                <option value="">{t('admin.appt.pickService')}</option>
                {list.map((s) => (
                  <option key={s.id} value={s.id}>
                    {`${localize(s.name, lang)} (${s.durationMinutes} min)`}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('admin.appt.start')} error={err('start')} required>
              <Input type="datetime-local" value={values.start} onChange={set('start')} />
            </Field>
          </div>
          <Field label={t('admin.appt.name')} error={err('name')} required>
            <Input value={values.name} onChange={set('name')} autoComplete="off" />
          </Field>
          <div className={styles.row}>
            <Field label={t('admin.appt.email')}>
              <Input type="email" value={values.email} onChange={set('email')} autoComplete="off" />
            </Field>
            <Field label={t('admin.appt.phone')}>
              <Input type="tel" value={values.phone} onChange={set('phone')} autoComplete="off" />
            </Field>
          </div>
          <Field label={t('admin.appt.notes')}>
            <Textarea rows={3} value={values.notes} onChange={set('notes')} />
          </Field>
          {create.isError && (
            <p role="alert" className={styles.error}>
              {errorText(create.error)}
            </p>
          )}
          <div className={styles.actions}>
            <Button type="submit" disabled={create.isPending}>
              {t('admin.appt.create')}
            </Button>
          </div>
        </form>
      )}
    </QueryView>
  );
}
