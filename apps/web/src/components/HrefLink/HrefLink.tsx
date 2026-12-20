import type { AnchorHTMLAttributes } from 'react';
import { Link as RouterLink } from 'react-router';

/** MDS components render `as` with `href`; react-router's Link wants `to`. Bridges the prop name. */
export function HrefLink({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <RouterLink to={href} {...rest} />;
}
