import { useTranslation } from 'react-i18next';
import { apptErrorKey } from './errors';

/** Known RPC refusal in plain words, else the raw message inside "Save failed". */
export function useErrorText(): (error: unknown) => string {
  const { t } = useTranslation();
  return (error) => {
    const key = apptErrorKey(error);
    if (key) return t(key);
    return t('admin.error.saveFailed', { message: error instanceof Error ? error.message : String(error) });
  };
}
