import { Outlet } from 'react-router';
import { AdminLayout } from '@/layouts/AdminLayout';
import { SessionProvider } from '@/lib/session/session';
import { AdminNav } from '@/features/admin';
import { RequireAdmin, SignOutButton } from '@/features/auth';

/** Session for all of /admin (login included). Lazy chunk: public visitors never download it. */
export function AdminRoot() {
  return (
    <SessionProvider>
      <Outlet />
    </SessionProvider>
  );
}

/** Gated admin frame composed: features meet here. */
export function AdminSite() {
  return (
    <RequireAdmin>
      <AdminLayout nav={<AdminNav />} actions={<SignOutButton />} />
    </RequireAdmin>
  );
}
