import { screen } from '@testing-library/react';
import type { SessionState } from '@/lib/session/decideGate';
import { renderAdmin } from '@/test-utils/admin';
import { RequireAdmin } from './RequireAdmin';

const session = vi.hoisted(() => ({ current: { status: 'loading' } as SessionState }));
vi.mock('@/lib/session/session', () => ({ useSession: () => session.current }));
vi.mock('../api/auth', () => ({ useSignOut: () => ({ mutate: vi.fn(), isPending: false }) }));

function renderGate(path = '/admin/media?x=1') {
  return renderAdmin(<RequireAdmin>secret</RequireAdmin>, {
    path,
    extra: [{ path: '/admin/login', element: <p>login page</p> }],
  });
}

describe('RequireAdmin', () => {
  it('waits while the session loads', () => {
    session.current = { status: 'loading' };
    renderGate();
    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
    expect(screen.queryByText('secret')).toBeNull();
  });

  it('sends signed-out visitors to login with next', async () => {
    session.current = { status: 'signedOut' };
    const { router } = renderGate();
    expect(await screen.findByText('login page')).toBeInTheDocument();
    expect(router.state.location.search).toBe(`?next=${encodeURIComponent('/admin/media?x=1')}`);
  });

  it('refuses non-admin accounts', () => {
    session.current = { status: 'signedIn', isAdmin: false };
    renderGate();
    expect(screen.getByRole('heading', { name: 'This account is not an admin.' })).toBeInTheDocument();
    expect(screen.queryByText('secret')).toBeNull();
  });

  it('lets admins through', () => {
    session.current = { status: 'signedIn', isAdmin: true };
    renderGate();
    expect(screen.getByText('secret')).toBeInTheDocument();
  });
});
