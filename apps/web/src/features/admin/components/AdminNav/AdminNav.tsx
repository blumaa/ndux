import { SideNav, SideNavGroup, SideNavItem } from '@mond-design-system/react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { HrefLink } from '@/components/HrefLink/HrefLink';
import { useMessages, unreadCount } from '../../api/inbox';
import { activeHref, ADMIN_NAV } from '../../nav';

export function AdminNav() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const active = activeHref(pathname);
  const messages = useMessages();
  const unread = messages.data ? unreadCount(messages.data) : undefined;

  return (
    <SideNav label={t('admin.nav')}>
      <SideNavItem as={HrefLink} href="/admin" label={t('admin.dashboard')} active={pathname === '/admin'} />
      {ADMIN_NAV.map((group) => (
        <SideNavGroup key={group.label} label={t(group.label)}>
          {group.items.map((item) => (
            <SideNavItem
              key={item.href}
              as={HrefLink}
              href={item.href}
              label={t(item.label)}
              active={item.href === active}
              {...(item.href === '/admin/inbox' && unread ? { count: unread, countLabel: t('admin.inbox.unread') } : {})}
            />
          ))}
        </SideNavGroup>
      ))}
    </SideNav>
  );
}
