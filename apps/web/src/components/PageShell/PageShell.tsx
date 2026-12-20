import type { ReactNode } from 'react';
import styles from './PageShell.module.css';

/** Body column under the hero. `wide` for grids (cards, pricing). */
export function PageShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <div className={wide ? `${styles.body} ${styles.wide}` : styles.body}>{children}</div>;
}
