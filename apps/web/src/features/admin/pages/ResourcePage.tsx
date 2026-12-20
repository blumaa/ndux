import { Field, Select } from '@mond-design-system/react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useRows } from '../api/resources';
import { AdminPage, QueryView } from '@/components/AdminPage/AdminPage';
import { ResourceList } from '../components/ResourceList/ResourceList';
import { findResource } from '../resources/configs';
import type { ResourceConfig, Row } from '../resources/types';
import { resourcePath, useResourceParam } from './useResourceParam';

export function ResourcePage() {
  const config = useResourceParam();
  const { t } = useTranslation();
  return (
    <AdminPage title={t(config.title)}>
      {config.parent ? <ChildList config={config} parent={config.parent} /> : <PlainList config={config} />}
    </AdminPage>
  );
}

function PlainList({ config }: { config: ResourceConfig }) {
  const rows = useRows(config);
  return <QueryView query={rows}>{(all) => <ResourceList config={config} rows={all} basePath={resourcePath(config)} />}</QueryView>;
}

/** Child tables (prices in a group, sections on a page): pick the parent, list its children. */
function ChildList({ config, parent }: { config: ResourceConfig; parent: NonNullable<ResourceConfig['parent']> }) {
  const { t } = useTranslation();
  const parentConfig = findResource(parent.resource)!;
  const parents = useRows(parentConfig);
  const rows = useRows(config);
  const [search, setSearch] = useSearchParams();

  return (
    <QueryView query={parents}>
      {(parentRows: Row[]) => {
        const keyOf = (r: Row) => String(r[parentConfig.key]);
        const chosen = search.get('parent') ?? (parentRows[0] ? keyOf(parentRows[0]) : '');
        return (
          <>
            <Field label={t('admin.list.filter')}>
              <Select value={chosen} onChange={(e) => setSearch({ parent: e.target.value }, { replace: true })}>
                {parentRows.map((r) => (
                  <option key={keyOf(r)} value={keyOf(r)}>
                    {parentConfig.summary(r) || keyOf(r)}
                  </option>
                ))}
              </Select>
            </Field>
            <QueryView query={rows}>
              {(all) => (
                <ResourceList
                  config={config}
                  rows={all.filter((r) => String(r[parent.column]) === chosen)}
                  basePath={resourcePath(config)}
                  addSearch={`?parent=${encodeURIComponent(chosen)}`}
                />
              )}
            </QueryView>
          </>
        );
      }}
    </QueryView>
  );
}
