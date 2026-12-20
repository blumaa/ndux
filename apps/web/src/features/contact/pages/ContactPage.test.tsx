import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithContent } from '@/test-utils/content';
import { ContactPage } from './ContactPage';

function stubRpc(response: Response) {
  const fetchMock = vi.fn(async () => response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('ContactPage', () => {
  it('shows phone, email, address and notes', () => {
    renderWithContent(<ContactPage />);
    expect(screen.getAllByRole('link', { name: /612-710-8248/ })[0]).toHaveAttribute('href', 'tel:+16127108248');
    expect(screen.getByText(/Street parking/)).toBeInTheDocument();
  });

  it('validates before sending', async () => {
    const fetchMock = stubRpc(new Response('null'));
    renderWithContent(<ContactPage />);
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findAllByText('Required')).not.toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends to submit_contact and confirms', async () => {
    const fetchMock = stubRpc(new Response('null', { status: 200 }));
    renderWithContent(<ContactPage />);
    await userEvent.type(screen.getByLabelText(/^Name/), 'Ana');
    await userEvent.type(screen.getByLabelText(/^Email/), 'ana@example.com');
    await userEvent.type(screen.getByLabelText(/^Message/), 'Hola');
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findByRole('status')).toHaveTextContent(/on its way/);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/rest\/v1\/rpc\/submit_contact$/);
    expect(JSON.parse(String(init.body))).toMatchObject({ p_name: 'Ana', p_email: 'ana@example.com', p_website: '' });
  });

  it('reports rate limiting', async () => {
    stubRpc(new Response(JSON.stringify({ message: 'rate_limited' }), { status: 400 }));
    renderWithContent(<ContactPage />);
    await userEvent.type(screen.getByLabelText(/^Name/), 'Ana');
    await userEvent.type(screen.getByLabelText(/^Email/), 'ana@example.com');
    await userEvent.type(screen.getByLabelText(/^Message/), 'Hola');
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/too many/i);
  });
});
