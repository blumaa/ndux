import { Button, Field, Input, useToast } from '@mond-design-system/react';
import { useDeferredValue, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import en from '@/locales/en.json';
import es from '@/locales/es.json';
import { useCopy, useSaveCopy } from '../api/copy';
import { AdminPage, QueryView } from '@/components/AdminPage/AdminPage';
import { flattenCopy } from '../lib/copyKeys';
import styles from './CopyPage.module.css';

const BUNDLED_ES = new Map(flattenCopy(es));
const KEYS = flattenCopy(en).map(([key, value]) => ({ key, en: value, es: BUNDLED_ES.get(key) ?? '' }));

/** site_copy editor: bundled locale strings with per-language overrides. Blank = built-in text. */
export function CopyPage() {
  const { t } = useTranslation();
  const copy = useCopy();
  const [query, setQuery] = useState('');
  const needle = useDeferredValue(query.trim().toLowerCase());
  const shown = useMemo(
    () => KEYS.filter((k) => !needle || `${k.key} ${k.en} ${k.es}`.toLowerCase().includes(needle)),
    [needle],
  );

  return (
    <AdminPage title={t('admin.resource.copy')} intro={t('admin.copy.intro')}>
      <Field label={t('admin.copy.search')}>
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </Field>
      <QueryView query={copy}>
        {(rows) => {
          const saved = new Map(rows.map((r) => [`${r.key}|${r.lang}`, r.value]));
          if (shown.length === 0) return <p>{t('admin.copy.noMatch')}</p>;
          return (
            <ul className={styles.list}>
              {shown.map((k) => (
                <CopyItem
                  key={k.key}
                  entry={k}
                  savedEn={saved.get(`${k.key}|en`) ?? ''}
                  savedEs={saved.get(`${k.key}|es`) ?? ''}
                />
              ))}
            </ul>
          );
        }}
      </QueryView>
    </AdminPage>
  );
}

interface CopyItemProps {
  entry: { key: string; en: string; es: string };
  savedEn: string;
  savedEs: string;
}

function CopyItem({ entry, savedEn, savedEs }: CopyItemProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const save = useSaveCopy();
  const [values, setValues] = useState({ en: savedEn, es: savedEs });
  const dirty = values.en !== savedEn || values.es !== savedEs;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const changes = (['en', 'es'] as const)
      .filter((lang) => values[lang] !== (lang === 'en' ? savedEn : savedEs))
      .map((lang) => ({ key: entry.key, lang, value: values[lang] }));
    save.mutate(changes, { onSuccess: () => toast({ title: t('admin.action.saved'), tone: 'success' }) });
  }

  return (
    <li className={styles.item}>
      <form onSubmit={onSubmit} className={styles.form}>
        <code className={styles.key}>{entry.key}</code>
        <div className={styles.cols}>
          {(['en', 'es'] as const).map((lang) => (
            <Field
              key={lang}
              label={t(lang === 'en' ? 'admin.field.english' : 'admin.field.spanish')}
              hint={`${t('admin.copy.default')}: ${entry[lang]}`}
            >
              <Input
                lang={lang}
                value={values[lang]}
                placeholder={entry[lang]}
                onChange={(e) => setValues((v) => ({ ...v, [lang]: e.target.value }))}
              />
            </Field>
          ))}
        </div>
        {save.isError && (
          <p role="alert" className={styles.error}>
            {t('admin.error.saveFailed', { message: save.error.message })}
          </p>
        )}
        {dirty && (
          <Button type="submit" size="sm" variant="primary" loading={save.isPending}>
            {t('admin.action.save')}
          </Button>
        )}
      </form>
    </li>
  );
}
