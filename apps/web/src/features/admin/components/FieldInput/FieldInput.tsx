import { Button, Checkbox, Field, Input, Select, Textarea } from '@mond-design-system/react';
import { Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { mediaUrl, thumbPath } from '@/lib/media';
import { useMedia } from '../../api/media';
import type { AdminKey, FieldDef, FormValue, LocalizedForm } from '../../resources/types';
import { RichTextEditor } from '../RichTextEditor/RichTextEditor';
import styles from './FieldInput.module.css';

interface FieldInputProps {
  field: FieldDef;
  value: FormValue;
  onChange: (value: FormValue) => void;
  error?: AdminKey;
}

/** Sub-input props narrowed to one value shape. */
type Typed<V> = Omit<FieldInputProps, 'value'> & { value: V };

const LANG_KEYS = { en: 'admin.field.english', es: 'admin.field.spanish' } as const;

function LocalizedInput({ field, value, onChange, error }: Typed<LocalizedForm>) {
  const { t } = useTranslation();
  const label = t(field.label);
  return (
    <fieldset className={styles.localized}>
      <legend className={styles.legend}>{label}</legend>
      {field.hint && <p className={styles.hint}>{t(field.hint)}</p>}
      <div className={styles.pair}>
        {(['en', 'es'] as const).map((lang) => {
          const name = `${label} (${t(LANG_KEYS[lang])})`;
          const set = (text: string) => onChange({ ...value, [lang]: text });
          const err = lang === 'en' && error ? t(error) : undefined;
          if (field.kind === 'localizedRich') {
            return (
              <div key={lang} className={styles.richCell}>
                <span className={styles.langLabel}>{t(LANG_KEYS[lang])}</span>
                <RichTextEditor label={name} lang={lang} value={value[lang]} onChange={set} />
                {err && <p className={styles.error}>{err}</p>}
              </div>
            );
          }
          return (
            <Field key={lang} label={t(LANG_KEYS[lang])} error={err} required={lang === 'en' && field.required}>
              {field.kind === 'localizedLong' ? (
                <Textarea aria-label={name} lang={lang} rows={4} value={value[lang]} onChange={(e) => set(e.target.value)} />
              ) : (
                <Input aria-label={name} lang={lang} value={value[lang]} onChange={(e) => set(e.target.value)} />
              )}
            </Field>
          );
        })}
      </div>
    </fieldset>
  );
}

function LocalizedListInput({ field, value, onChange }: Typed<LocalizedForm[]>) {
  const { t } = useTranslation();
  const label = t(field.label);
  const set = (i: number, next: LocalizedForm) => onChange(value.map((v, j) => (j === i ? next : v)));
  return (
    <fieldset className={styles.localized}>
      <legend className={styles.legend}>{label}</legend>
      <ol className={styles.list}>
        {value.map((item, i) => (
          <li key={i} className={styles.listRow}>
            {(['en', 'es'] as const).map((lang) => (
              <Input
                key={lang}
                aria-label={`${label} ${i + 1} (${t(LANG_KEYS[lang])})`}
                lang={lang}
                placeholder={t(LANG_KEYS[lang])}
                value={item[lang]}
                onChange={(e) => set(i, { ...item, [lang]: e.target.value })}
              />
            ))}
            <Button
              variant="ghost"
              size="sm"
              aria-label={`${t('admin.field.removeItem')} ${i + 1}`}
              iconLeft={<Trash2 aria-hidden="true" size={16} />}
              onClick={() => onChange(value.filter((_, j) => j !== i))}
            />
          </li>
        ))}
      </ol>
      <div>
        <Button variant="secondary" size="sm" iconLeft={<Plus aria-hidden="true" size={16} />} onClick={() => onChange([...value, { en: '', es: '' }])}>
          {t('admin.field.addItem')}
        </Button>
      </div>
    </fieldset>
  );
}

function ImageInput({ field, value, onChange }: Typed<string>) {
  const { t } = useTranslation();
  const media = useMedia();
  const paths = media.data?.map((m) => m.path) ?? [];
  // Keep a path the library does not list (demo, or seeded before import): never drop a saved value.
  if (value && !paths.includes(value)) paths.unshift(value);
  return (
    <Field label={t(field.label)}>
      <div className={styles.image}>
        {value ? (
          <img className={styles.thumb} src={mediaUrl(value.startsWith('/') ? value : thumbPath(value))} alt="" />
        ) : (
          <span className={styles.noImage}>{t('admin.field.noImage')}</span>
        )}
        <Select value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{t('admin.field.noImage')}</option>
          {paths.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </Select>
      </div>
    </Field>
  );
}

const INPUT_TYPE = {
  email: 'email',
  url: 'url',
  number: 'number',
  coordinate: 'number',
  money: 'number',
  datetime: 'datetime-local',
  date: 'date',
  time: 'time',
} as const;

/** 0=Sun .. 6=Sat (Postgres dow). Names from Intl in the admin's language: 2027-03-07 is a Sunday. */
function weekdayNames(lang: string): string[] {
  const fmt = new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: 'UTC' });
  return Array.from({ length: 7 }, (_, d) => fmt.format(Date.UTC(2027, 2, 7 + d)));
}

/** One control per field kind. Labels, hints, errors via MDS Field. */
export function FieldInput(props: FieldInputProps) {
  const { t, i18n } = useTranslation();
  const { field, value, onChange, error } = props;

  switch (field.kind) {
    case 'localized':
    case 'localizedLong':
    case 'localizedRich':
      return <LocalizedInput {...props} value={value as LocalizedForm} />;
    case 'localizedList':
      return <LocalizedListInput {...props} value={value as LocalizedForm[]} />;
    case 'image':
      return <ImageInput {...props} value={value as string} />;
    case 'boolean':
      return <Checkbox label={t(field.label)} checked={value === true} onChange={(e) => onChange(e.target.checked)} />;
    default:
      break;
  }

  const text = value as string;
  const hint = field.hint ? t(field.hint) : undefined;
  const err = error ? t(error) : undefined;
  return (
    <Field label={t(field.label)} hint={hint} error={err} required={field.required}>
      {field.kind === 'weekday' ? (
        <Select value={text} onChange={(e) => onChange(e.target.value)}>
          <option value="" disabled />
          {weekdayNames(i18n.language).map((name, d) => (
            <option key={name} value={String(d)}>{name}</option>
          ))}
        </Select>
      ) : field.kind === 'select' ? (
        <Select value={text} onChange={(e) => onChange(e.target.value)}>
          {field.options?.map((o) => (
            <option key={o.value} value={o.value}>{t(o.label)}</option>
          ))}
        </Select>
      ) : field.kind === 'textarea' ? (
        <Textarea rows={4} value={text} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input
          type={field.kind in INPUT_TYPE ? INPUT_TYPE[field.kind as keyof typeof INPUT_TYPE] : 'text'}
          step={field.kind === 'money' ? '0.01' : field.kind === 'coordinate' ? 'any' : undefined}
          min={field.kind === 'number' || field.kind === 'money' ? 0 : undefined}
          value={text}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}
