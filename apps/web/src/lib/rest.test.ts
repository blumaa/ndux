import * as z from 'zod/mini';
import { ApiError, callFunction, rpc } from './rest';

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('rpc', () => {
  it('POSTs args with apikey header only and parses the result', async () => {
    fetchMock.mockResolvedValue(json(200, { n: 1 }));
    const out = await rpc('thing', { a: 1 }, z.object({ n: z.number() }));
    expect(out).toEqual({ n: 1 });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://test.example.invalid/rest/v1/rpc/thing');
    expect(init?.method).toBe('POST');
    const headers = new Headers(init?.headers);
    expect(headers.get('apikey')).toBe('sb_publishable_test-only');
    expect(headers.get('authorization')).toBeNull();
    expect(init?.body).toBe('{"a":1}');
  });

  it('treats 204 No Content (void function) as null', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(rpc('submit', {}, z.null())).resolves.toBeNull();
  });

  it('maps a raised app code to ApiError.code', async () => {
    fetchMock.mockResolvedValue(json(400, { code: 'P0001', message: 'slot_taken', details: null, hint: null }));
    const err = await rpc('book', {}, z.unknown()).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ code: 'slot_taken', status: 400 });
  });

  it('keeps pg code when message is not an app code', async () => {
    fetchMock.mockResolvedValue(json(404, { code: 'PGRST202', message: 'Could not find the function' }));
    await expect(rpc('x', {}, z.unknown())).rejects.toMatchObject({ code: 'PGRST202' });
  });

  it('reports network failure as code network', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(rpc('x', {}, z.unknown())).rejects.toMatchObject({ code: 'network', status: 0 });
  });

  it('rejects a response that fails the schema', async () => {
    fetchMock.mockResolvedValue(json(200, { n: 'no' }));
    await expect(rpc('x', {}, z.object({ n: z.number() }))).rejects.toMatchObject({ code: 'bad_response' });
  });
});

describe('callFunction', () => {
  it('POSTs to functions/v1 and maps {error} bodies', async () => {
    fetchMock.mockResolvedValue(json(429, { error: 'rate_limited' }));
    await expect(callFunction('book', { x: 1 }, z.unknown())).rejects.toMatchObject({ code: 'rate_limited', status: 429 });
    expect(fetchMock.mock.calls[0]![0]).toBe('https://test.example.invalid/functions/v1/book');
  });
});
