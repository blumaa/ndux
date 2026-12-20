import { QueryView } from '@/components/AdminPage/AdminPage';
import { useRows } from '../../api/resources';
import type { ResourceConfig } from '../../resources/types';
import { ResourceForm } from '../ResourceForm/ResourceForm';

/** One-row table (singleton.keyValue): straight to the form. */
export function SingletonForm({ config }: { config: ResourceConfig }) {
  const rows = useRows(config);
  return (
    <QueryView query={rows}>
      {(all) => <ResourceForm config={config} row={all.find((r) => r[config.key] === config.singleton?.keyValue)} />}
    </QueryView>
  );
}
