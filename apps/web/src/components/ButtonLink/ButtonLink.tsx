import { Button, type ButtonShape, type ButtonSize, type ButtonVariant } from '@mond-design-system/react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { HrefLink } from '../HrefLink/HrefLink';

/* Button's own props don't admit `to` or `target`: adapters keep callers typed. */

function NewTabAnchor(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} target="_blank" rel="noopener noreferrer" />;
}

interface Common {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  fullWidth?: boolean;
  className?: string;
}

type ButtonLinkProps = Common & ({ to: string; href?: never; external?: never } | { href: string; external?: boolean; to?: never });

/** Navigation that looks like a button. `to` = in-app (client-side), `href` = plain link, `external` = new tab. */
export function ButtonLink({ to, href, external, ...rest }: ButtonLinkProps) {
  if (to !== undefined) return <Button as={HrefLink} href={to} {...rest} />;
  return <Button as={external ? NewTabAnchor : 'a'} href={href} {...rest} />;
}
