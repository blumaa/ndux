import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight, Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, ExternalLink,
  Languages, Mail, MapPin, Menu, Phone, X,
} from 'lucide-react';
import { Icon as SystemIcon, IconProvider, type IconProps as SystemIconProps } from '@mond-design-system/react';
import styles from './Icon.module.css';

/* Explicit map, not lucide's `icons` index: the index defeats tree-shaking. Add a name here when a screen needs it. */
const ICONS = {
  'arrow-right': ArrowRight,
  calendar: Calendar,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  clock: Clock,
  'external-link': ExternalLink,
  languages: Languages,
  mail: Mail,
  'map-pin': MapPin,
  menu: Menu,
  phone: Phone,
  x: X,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;
export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export interface IconProps extends Omit<SystemIconProps, 'name'> {
  name: IconName;
}

/** MDS types `name` as string; this union turns a typo into a build error. App call sites use this, never MDS Icon. */
export function Icon(props: IconProps) {
  return <SystemIcon {...props} />;
}

function glyph(name: string): ReactNode {
  const Glyph: LucideIcon | undefined = ICONS[name as IconName];
  if (Glyph === undefined) throw new Error(`Icon "${name}" is not registered in components/Icon/Icon.tsx.`);
  return <Glyph className={styles.glyph} aria-hidden="true" />;
}

/** Mounts the app's icon set. One per tree, outermost: the error screen draws icons too. */
export function IconRegistry({ children }: { children?: ReactNode }) {
  return <IconProvider render={glyph}>{children}</IconProvider>;
}
