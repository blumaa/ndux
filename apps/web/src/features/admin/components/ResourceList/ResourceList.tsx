import { Button, ConfirmDialog, useToast } from '@mond-design-system/react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/ButtonLink/ButtonLink';
import { useRemoveRow, useReorder } from '../../api/resources';
import { moveKey } from '../../lib/order';
import type { ResourceConfig, Row } from '../../resources/types';
import styles from './ResourceList.module.css';

interface ResourceListProps {
  config: ResourceConfig;
  rows: Row[];
  /** Base path for edit/new links. */
  basePath: string;
  /** Query string carried onto "Add" (parent scope). */
  addSearch?: string;
}

const icon = (Glyph: typeof Plus) => <Glyph aria-hidden="true" size={16} />;

export function ResourceList({ config, rows, basePath, addSearch = '' }: ResourceListProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const remove = useRemoveRow(config);
  const reorder = useReorder(config);
  const [doomed, setDoomed] = useState<Row | null>(null);
  const keys = rows.map((r) => String(r[config.key]));

  function move(index: number, dir: -1 | 1) {
    const next = moveKey(keys, index, dir);
    if (next) reorder.mutate(next);
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.bar}>
        <p className={styles.count}>{t('admin.list.count', { count: rows.length })}</p>
        <ButtonLink to={`${basePath}/new${addSearch}`} variant="primary" iconLeft={icon(Plus)}>
          {t('admin.action.add')}
        </ButtonLink>
      </div>
      {rows.length === 0 ? (
        <p className={styles.empty}>{t('admin.list.empty')}</p>
      ) : (
        <ol className={styles.list}>
          {rows.map((row, i) => {
            const label = config.summary(row) || keys[i];
            return (
              <li key={keys[i]} className={styles.row}>
                <span className={styles.label}>{label}</span>
                <span className={styles.actions}>
                  {config.sortable && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`${t('admin.action.moveUp')}: ${label}`}
                        iconLeft={icon(ArrowUp)}
                        disabled={i === 0 || reorder.isPending}
                        onClick={() => move(i, -1)}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`${t('admin.action.moveDown')}: ${label}`}
                        iconLeft={icon(ArrowDown)}
                        disabled={i === rows.length - 1 || reorder.isPending}
                        onClick={() => move(i, 1)}
                      />
                    </>
                  )}
                  <ButtonLink
                    to={`${basePath}/${encodeURIComponent(keys[i] ?? '')}`}
                    variant="ghost"
                    size="sm"
                    iconLeft={icon(Pencil)}
                  >
                    {t('admin.action.edit')}
                    <span className={styles.srOnly}>: {label}</span>
                  </ButtonLink>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`${t('admin.action.delete')}: ${label}`}
                    iconLeft={icon(Trash2)}
                    onClick={() => setDoomed(row)}
                  />
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {reorder.isError && <p role="alert" className={styles.error}>{t('admin.error.saveFailed', { message: reorder.error.message })}</p>}
      <ConfirmDialog
        target={doomed}
        onClose={() => setDoomed(null)}
        onConfirm={(row) =>
          remove.mutateAsync(row[config.key]).then(() => toast({ title: t('admin.action.deleted'), tone: 'success' }))
        }
        title={t('admin.confirm.deleteTitle')}
        description={t('admin.confirm.deleteBody')}
        confirmLabel={t('admin.action.delete')}
        cancelLabel={t('admin.action.cancel')}
        tone="danger"
        errorMessage={(message) => t('admin.error.saveFailed', { message })}
      />
    </div>
  );
}
