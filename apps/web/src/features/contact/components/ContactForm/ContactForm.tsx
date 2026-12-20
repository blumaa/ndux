import { Button, Field, Input, Textarea } from '@mond-design-system/react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/lib/rest';
import { SectionTitle } from '@/components/SectionTitle/SectionTitle';
import { useSubmitContact } from '../../api/submitContact';
import { validateContact, type ContactErrors, type ContactValues } from '../contactSchema';
import styles from './ContactForm.module.css';

const EMPTY: ContactValues = { name: '', email: '', phone: '', message: '', website: '' };

function failureKey(error: unknown): 'contact.rateLimited' | 'contact.failed' {
  return error instanceof ApiError && error.code === 'rate_limited' ? 'contact.rateLimited' : 'contact.failed';
}

export function ContactForm() {
  const { t } = useTranslation();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const submit = useSubmitContact();

  const change = (key: keyof ContactValues) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const result = validateContact(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    submit.mutate(result.data, { onSuccess: () => setValues(EMPTY) });
  }

  const err = (key: keyof ContactValues) => {
    const code = errors[key];
    return code ? t(code) : undefined;
  };

  return (
    <section aria-labelledby="contact-form-title" className={styles.panel}>
      <SectionTitle id="contact-form-title">{t('contact.formTitle')}</SectionTitle>
      {submit.isSuccess ? (
        <p role="status" className={styles.sent}>{t('contact.sent')}</p>
      ) : (
        <form noValidate onSubmit={onSubmit} className={styles.form}>
          <Field label={t('contact.name')} error={err('name')} required>
            <Input value={values.name} onChange={change('name')} autoComplete="name" />
          </Field>
          <Field label={t('contact.emailField')} error={err('email')} required>
            <Input type="email" value={values.email} onChange={change('email')} autoComplete="email" />
          </Field>
          <Field label={t('contact.phone')} error={err('phone')}>
            <Input type="tel" value={values.phone} onChange={change('phone')} autoComplete="tel" />
          </Field>
          <Field label={t('contact.message')} error={err('message')} required>
            <Textarea rows={6} value={values.message} onChange={change('message')} />
          </Field>
          <div className={styles.trap} aria-hidden="true">
            <label>
              {t('contact.honeypot')}
              <input tabIndex={-1} autoComplete="off" value={values.website} onChange={change('website')} />
            </label>
          </div>
          {submit.isError && (
            <p role="alert" className={styles.error}>{t(failureKey(submit.error))}</p>
          )}
          <div>
            <Button type="submit" variant="primary" shape="pill" loading={submit.isPending}>
              {submit.isPending ? t('contact.sending') : t('contact.send')}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
