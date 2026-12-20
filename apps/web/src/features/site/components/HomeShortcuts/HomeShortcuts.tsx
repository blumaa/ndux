import { Link as RouterLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon/Icon';
import { useLangPath } from '@/lib/i18n/useLang';
import styles from './HomeShortcuts.module.css';

// Old home page's three link rows.
const LINKS = [
  { slug: 'contact', key: 'home.linkContact' },
  { slug: 'services', key: 'home.linkServices' },
  { slug: 'about', key: 'home.linkAbout' },
] as const;

export function HomeShortcuts() {
  const { t } = useTranslation();
  const path = useLangPath();
  return (
    <nav aria-label={t('home.moreTitle')}>
      <ul className={styles.list}>
        {LINKS.map((link) => (
          <li key={link.slug}>
            <RouterLink to={path(link.slug)} className={styles.link}>
              {t(link.key)} <Icon name="arrow-right" />
            </RouterLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
