import { decideGate } from './decideGate';

describe('decideGate', () => {
  it('waits while the session loads', () => {
    expect(decideGate({ status: 'loading' })).toBe('wait');
  });
  it('sends signed-out visitors to login', () => {
    expect(decideGate({ status: 'signedOut' })).toBe('login');
  });
  it('denies signed-in non-admins', () => {
    expect(decideGate({ status: 'signedIn', isAdmin: false })).toBe('denied');
  });
  it('lets admins in', () => {
    expect(decideGate({ status: 'signedIn', isAdmin: true })).toBe('allow');
  });
});
