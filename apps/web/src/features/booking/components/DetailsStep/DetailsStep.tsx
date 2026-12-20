import { Button, Checkbox, Field, Input, Textarea } from '@mond-design-system/react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { env } from '@/lib/env';
import { useLang, useLocalize } from '@/lib/i18n/useLang';
import type { BookingInfo } from '../../api/booking';
import { Turnstile } from '../Turnstile/Turnstile';
import { validateDetails, type Details, type DetailsErrors, type DetailsValues } from './detailsSchema';
import styles from './DetailsStep.module.css';

interface Props {
  values: DetailsValues;
  onValues: (v: DetailsValues) => void;
  policy: BookingInfo['policy'];
  pending: boolean;
  error: string | null;
  onSubmit: (details: Details, turnstileToken: string) => void;
}

type TextKey = 'name' | 'email' | 'phone' | 'notes' | 'website';

/** Client details + policy agreement. Values live in BookPage so a lost slot keeps the typing. */
export function DetailsStep({ values, onValues, policy, pending, error, onSubmit }: Props) {
  const { t } = useTranslation();
  const lang = useLang();
  const l = useLocalize();
  const [errors, setErrors] = useState<DetailsErrors>({});
  const [token, setToken] = useState('');
  const [captchaError, setCaptchaError] = useState(false);
  const needsCaptcha = Boolean(env.turnstileSiteKey);

  const text = (key: TextKey) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    onValues({ ...values, [key]: e.target.value });
  const err = (key: keyof DetailsValues) => (errors[key] ? t(errors[key]) : undefined);

  function submit(e: FormEvent) {
    e.preventDefault();
    const result = validateDetails(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    if (needsCaptcha && !token) {
      setCaptchaError(true);
      return;
    }
    onSubmit(result.data, token);
  }

  const policyText = l(policy);

  return (
    <form noValidate onSubmit={submit} className={styles.form}>
      <div className={styles.row}>
        <Field label={t('booking.form.name')} error={err('name')} required>
          <Input value={values.name} onChange={text('name')} autoComplete="name" />
        </Field>
        <Field label={t('booking.form.email')} error={err('email')} required>
          <Input type="email" value={values.email} onChange={text('email')} autoComplete="email" />
        </Field>
      </div>
      <Field label={t('booking.form.phone')} hint={t('booking.form.phoneHint')} error={err('phone')}>
        <Input type="tel" value={values.phone} onChange={text('phone')} autoComplete="tel" />
      </Field>
      <Field label={t('booking.form.notes')} hint={t('booking.form.notesHint')} error={err('notes')}>
        <Textarea rows={4} value={values.notes} onChange={text('notes')} />
      </Field>
      <Checkbox
        label={t('booking.form.firstVisit')}
        checked={values.firstVisit}
        onChange={(e) => onValues({ ...values, firstVisit: e.target.checked })}
      />
      {policyText && (
        <div className={styles.policy}>
          <h3 className={styles.policyTitle}>{t('booking.form.policyTitle')}</h3>
          <p>{policyText}</p>
        </div>
      )}
      <div>
        <Checkbox
          label={t('booking.form.agreeLabel')}
          checked={values.agree}
          aria-invalid={errors.agree ? true : undefined}
          aria-describedby={errors.agree ? 'agree-error' : undefined}
          onChange={(e) => onValues({ ...values, agree: e.target.checked })}
        />
        {errors.agree && (
          <p id="agree-error" className={styles.fieldError}>
            {t(errors.agree)}
          </p>
        )}
      </div>
      <div className={styles.trap} aria-hidden="true">
        <label>
          {t('contact.honeypot')}
          <input tabIndex={-1} autoComplete="off" value={values.website} onChange={text('website')} />
        </label>
      </div>
      {env.turnstileSiteKey && (
        <Turnstile
          siteKey={env.turnstileSiteKey}
          lang={lang}
          onToken={(tk) => {
            setToken(tk);
            setCaptchaError(false);
          }}
          onError={() => setToken('')}
        />
      )}
      {captchaError && (
        <p role="alert" className={styles.error}>
          {t('booking.form.captcha')}
        </p>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div>
        <Button type="submit" variant="primary" shape="pill" loading={pending}>
          {pending ? t('booking.form.booking') : t('booking.form.confirm')}
        </Button>
      </div>
    </form>
  );
}
