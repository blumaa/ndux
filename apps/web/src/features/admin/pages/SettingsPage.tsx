import { useTranslation } from 'react-i18next';
import { AdminPage } from '@/components/AdminPage/AdminPage';
import { SingletonForm } from '../components/SingletonForm/SingletonForm';
import { settings } from '../resources/configs';

export function SettingsPage() {
  const { t } = useTranslation();
  return (
    <AdminPage title={t(settings.title)}>
      <SingletonForm config={settings} />
    </AdminPage>
  );
}
