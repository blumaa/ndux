import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { data, useNavigate, useParams, useSearchParams } from 'react-router';
import { ButtonLink } from '@/components/ButtonLink/ButtonLink';
import { useRows } from '../api/resources';
import { AdminPage, QueryView } from '@/components/AdminPage/AdminPage';
import { ResourceForm } from '../components/ResourceForm/ResourceForm';
import type { Row } from '../resources/types';
import { resourcePath, useResourceParam } from './useResourceParam';

/** `/admin/content/:resource/new` (no :key) or `/admin/content/:resource/:key`. */
export function ResourceEditPage() {
  const config = useResourceParam();
  const { key } = useParams();
  const [search] = useSearchParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const rows = useRows(config);

  return (
    <QueryView query={rows}>
      {(all: Row[]) => {
        const row = key === undefined ? undefined : all.find((r) => String(r[config.key]) === key);
        if (key !== undefined && !row) throw data('Not found', { status: 404 });
        const parentKey = row && config.parent ? String(row[config.parent.column]) : (search.get('parent') ?? undefined);
        const listUrl = resourcePath(config) + (config.parent && parentKey ? `?parent=${encodeURIComponent(parentKey)}` : '');
        const siblings = config.parent ? all.filter((r) => String(r[config.parent!.column]) === parentKey) : all;
        const nextSort = siblings.reduce((max, r) => Math.max(max, Number(r.sort ?? -1)), -1) + 1;
        const title = row ? config.summary(row) || t('admin.action.edit') : `${t('admin.action.add')}: ${t(config.title)}`;
        return (
          <AdminPage
            title={title}
            back={
              <ButtonLink to={listUrl} variant="ghost" size="sm" iconLeft={<ArrowLeft aria-hidden="true" size={16} />}>
                {t(config.title)}
              </ButtonLink>
            }
          >
            <ResourceForm
              key={key ?? 'new'}
              config={config}
              row={row}
              parentKey={parentKey}
              nextSort={nextSort}
              onSaved={() => void navigate(listUrl)}
              onCancel={() => void navigate(listUrl)}
            />
          </AdminPage>
        );
      }}
    </QueryView>
  );
}
