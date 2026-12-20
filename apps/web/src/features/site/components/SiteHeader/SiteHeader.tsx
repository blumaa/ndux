import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, NavLink, useLocation } from 'react-router';
import { Button, Sheet, SheetBody, SheetHeader } from '@mond-design-system/react';
import { ButtonLink } from '@/components/ButtonLink/ButtonLink';
import { Icon } from '@/components/Icon/Icon';
import { useLang } from '@/lib/i18n/useLang';
import { useNavItems } from './useNavItems';
import styles from './SiteHeader.module.css';

interface SiteHeaderProps {
  /** Language switch, composed in app/ (shared component). */
  langToggle: ReactNode;
}

export function SiteHeader({ langToggle }: SiteHeaderProps) {
  const { t } = useTranslation();
  const lang = useLang();
  const items = useNavItems();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const [openedAt, setOpenedAt] = useState(pathname);
  // Close the drawer when a link inside it navigates (render-time reset, no effect).
  if (open && openedAt !== pathname) {
    setOpen(false);
  }

  const links = (variant: 'bar' | 'drawer') => (
    <ul className={variant === 'bar' ? styles.barLinks : styles.drawerLinks}>
      {items.map((item) => (
        <li key={item.slug}>
          <NavLink to={`/${lang}/${item.slug}`} className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}>
            {item.label}
          </NavLink>
        </li>
      ))}
    </ul>
  );

  return (
    <header className={styles.bar}>
      <div className={styles.inner}>
        <RouterLink to={`/${lang}`} className={styles.logo} aria-label={t('nav.home')}>
          <img src="/logo-320.jpg" srcSet="/logo-320.jpg 320w, /logo-640.jpg 640w" sizes="56px" width={56} height={56} alt="" />
          <span className={styles.wordmark}>Wild Crocus</span>
        </RouterLink>
        <nav aria-label={t('a11y.mainNav')} className={styles.desktopNav}>
          {links('bar')}
        </nav>
        <div className={styles.actions}>
          <span className={styles.lang}>{langToggle}</span>
          <ButtonLink to={`/${lang}/book`} variant="primary" shape="pill" size="sm" className={styles.book}>
            {t('nav.book')}
          </ButtonLink>
          <span className={styles.menuButton}>
            <Button
              variant="ghost"
              iconOnly
              aria-label={t('a11y.openMenu')}
              aria-expanded={open}
              iconLeft={<Icon name="menu" />}
              onClick={() => {
                setOpenedAt(pathname);
                setOpen(true);
              }}
            />
          </span>
        </div>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} label={t('nav.menu')}>
        <SheetHeader onClose={() => setOpen(false)} closeLabel={t('a11y.closeMenu')}>
          {t('nav.menu')}
        </SheetHeader>
        <SheetBody>
          <nav aria-label={t('a11y.mainNav')}>{links('drawer')}</nav>
          <div className={styles.drawerFoot}>{langToggle}</div>
        </SheetBody>
      </Sheet>
    </header>
  );
}
