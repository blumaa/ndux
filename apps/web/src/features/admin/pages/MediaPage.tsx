import { Button, ConfirmDialog, FileDrop, useToast } from '@mond-design-system/react';
import { Copy, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { mediaUrl, thumbPath } from '@/lib/media';
import { useMedia, useRemoveMedia, useUploadMedia } from '../api/media';
import { AdminPage, QueryView } from '@/components/AdminPage/AdminPage';
import styles from './MediaPage.module.css';

/** Image library: upload (browser resize to webp 2048 + 640), browse, copy name, delete. */
export function MediaPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const media = useMedia();
  const upload = useUploadMedia();
  const remove = useRemoveMedia();
  const [doomed, setDoomed] = useState<string | null>(null);

  function onFiles(files: File[]) {
    for (const file of files) upload.mutate(file);
  }

  function copyName(path: string) {
    void navigator.clipboard.writeText(path).then(() => toast({ title: t('admin.media.copied'), description: path }));
  }

  return (
    <AdminPage title={t('admin.resource.media')}>
      <FileDrop
        label={upload.isPending ? t('admin.action.uploading') : t('admin.media.drop')}
        hint={t('admin.media.hint')}
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={upload.isPending}
        onFiles={onFiles}
      />
      {upload.isError && (
        <p role="alert" className={styles.error}>
          {t('admin.media.failed', { message: upload.error.message })}
        </p>
      )}
      <QueryView query={media}>
        {(items) =>
          items.length === 0 ? (
            <p>{t('admin.media.empty')}</p>
          ) : (
            <ul className={styles.grid}>
              {items.map(({ path }) => (
                <li key={path} className={styles.tile}>
                  <img
                    className={styles.thumb}
                    src={mediaUrl(thumbPath(path))}
                    alt={t('admin.media.alt', { name: path })}
                    loading="lazy"
                    width={640}
                    height={480}
                  />
                  <span className={styles.name}>{path}</span>
                  <span className={styles.actions}>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`${t('admin.media.copyPath')}: ${path}`}
                      iconLeft={<Copy aria-hidden="true" size={16} />}
                      onClick={() => copyName(path)}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`${t('admin.action.delete')}: ${path}`}
                      iconLeft={<Trash2 aria-hidden="true" size={16} />}
                      onClick={() => setDoomed(path)}
                    />
                  </span>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
      <ConfirmDialog
        target={doomed}
        onClose={() => setDoomed(null)}
        onConfirm={(path) => remove.mutateAsync(path)}
        title={t('admin.confirm.deleteTitle')}
        description={t('admin.confirm.deleteBody')}
        confirmLabel={t('admin.action.delete')}
        cancelLabel={t('admin.action.cancel')}
        tone="danger"
        errorMessage={(message) => t('admin.error.saveFailed', { message })}
      />
    </AdminPage>
  );
}
