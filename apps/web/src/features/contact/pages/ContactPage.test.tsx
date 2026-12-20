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

  it('shows the studio on a map', () => {
    renderWithContent(<ContactPage />);
    const map = screen.getByTitle(/Map: 314 Clifton Avenue/);
    expect(map.getAttribute('src')).toMatch(/^https:\/\/www\.openstreetmap\.org\/export\/embed\.html\?bbox=.*&marker=44\.9664269%2C-93\.2840381/);
    expect(screen.getByRole('link', { name: /View larger map/ })).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org/?mlat=44.9664269&mlon=-93.2840381#map=17/44.9664269/-93.2840381',
    );
  });

  it('puts the page notes above the form, as on the old site', () => {
    renderWithContent(<ContactPage />);
    const note = screen.getByText(/contact me using the form below/);
    const form = screen.getByRole('button', { name: 'Send message' });
    expect(note.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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
