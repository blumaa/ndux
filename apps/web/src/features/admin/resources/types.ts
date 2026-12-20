import type { ParseKeys } from 'i18next';

export type AdminKey = Extract<ParseKeys, `admin.${string}`>;

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'url'
  | 'slug'
  | 'number'
  /** Signed decimal degrees (map pin). */
  | 'coordinate'
  | 'money'
  | 'boolean'
  | 'image'
  | 'select'
  | 'datetime'
  | 'date'
  | 'time'
  | 'weekday'
  | 'localized'
  | 'localizedLong'
  | 'localizedRich'
  | 'localizedList';

export interface FieldDef {
  name: string;
  kind: FieldKind;
  label: AdminKey;
  hint?: AdminKey;
  required?: boolean;
  /** select only. */
  options?: readonly { value: string; label: AdminKey }[];
}

export type Row = Record<string, unknown>;
export type LocalizedForm = { en: string; es: string };
export type FormValue = string | boolean | LocalizedForm | LocalizedForm[];
export type FormValues = Record<string, FormValue>;

/** One editable table. Data, not code: the generic list + form render any of these. */
export interface ResourceConfig {
  /** URL segment + i18n suffix. */
  id: string;
  table: string;
  /** Primary key column. */
  key: 'id' | 'slug' | 'day';
  title: AdminKey;
  /** Row text in the list. */
  summary: (row: Row) => string;
  /** Up/down reorder via admin_reorder RPC. Needs a `sort` column. */
  sortable: boolean;
  fields: readonly FieldDef[];
  defaults?: Row;
  /** Children scoped by parent column (price_items by group_id, page_sections by page_slug). */
  parent?: { column: string; resource: string };
  /** Single row (site_settings). No list: form only. */
  singleton?: { keyValue: number | string };
  /** Order for unsortable lists. */
  orderBy?: { column: string; ascending: boolean };
}
