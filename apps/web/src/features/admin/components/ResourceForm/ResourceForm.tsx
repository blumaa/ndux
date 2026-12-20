import { Button, useToast } from '@mond-design-system/react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSaveRow } from '../../api/resources';
import { emptyForm, formToRow, rowToForm, validate, type FormErrors } from '../../lib/fields';
import type { FormValue, ResourceConfig, Row } from '../../resources/types';
import { FieldInput } from '../FieldInput/FieldInput';
import styles from './ResourceForm.module.css';

interface ResourceFormProps {
  config: ResourceConfig;
  /** Saved row to edit; absent = new. */
  row?: Row;
  /** New child rows get this parent key (price item -> group). */
  parentKey?: string;
  /** New rows land last. */
  nextSort?: number;
  onSaved?: (row: Row) => void;
  onCancel?: () => void;
}

export function ResourceForm({ config, row, parentKey, nextSort, onSaved, onCancel }: ResourceFormProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const save = useSaveRow(config);
  const [values, setValues] = useState(() => (row ? rowToForm(config.fields, row) : emptyForm(config.fields, config.defaults)));
  const [errors, setErrors] = useState<FormErrors>({});

  const set = (name: string) => (value: FormValue) => setValues((v) => ({ ...v, [name]: value }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const found = validate(config.fields, values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const out = formToRow(config.fields, values);
    if (!row) {
      if (config.parent && parentKey) out[config.parent.column] = parentKey;
      if (config.sortable && nextSort !== undefined) out.sort = nextSort;
    }
    save.mutate(
      { row: out, originalKey: row?.[config.key] },
      {
        onSuccess: (saved) => {
          toast({ title: t('admin.action.saved'), tone: 'success' });
          onSaved?.(saved);
        },
      },
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className={styles.form}>
      {config.fields.map((field) => (
        <FieldInput
          key={field.name}
          field={field}
          value={values[field.name] ?? ''}
          onChange={set(field.name)}
          error={errors[field.name]}
        />
      ))}
      {save.isError && (
        <p role="alert" className={styles.error}>
          {t('admin.error.saveFailed', { message: save.error.message })}
        </p>
      )}
      <div className={styles.actions}>
        <Button type="submit" variant="primary" loading={save.isPending}>
          {save.isPending ? t('admin.action.saving') : t('admin.action.save')}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            {t('admin.action.cancel')}
          </Button>
        )}
      </div>
    </form>
  );
}
