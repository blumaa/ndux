import { data, useParams } from 'react-router';
import { findResource } from '../resources/configs';
import type { ResourceConfig } from '../resources/types';

/** Config for `:resource`, or a 404 to the route errorElement. */
export function useResourceParam(): ResourceConfig {
  const config = findResource(useParams().resource ?? '');
  if (!config) throw data('Not found', { status: 404 });
  return config;
}

export const resourcePath = (config: ResourceConfig) => `/admin/content/${config.id}`;
