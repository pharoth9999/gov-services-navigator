import { Logger } from '@nestjs/common';
import type { ReferenceService } from '../reference/reference.service.js';
import { ExtractService } from './extract.service.js';

const TOKEN = 'token-for-tests';
const TEXT = 'ដី ៩០ ម៉ែត្រការ៉េ នៅទួលគោក';
const draft = {
  khan_code: '1204',
  action: 'new_build',
  home_type: 'flat',
  residential_only: null,
  area_m2: 90,
  area_basis: 'plot',
  storeys: null,
  basement: null,
};

const service = (dataset: unknown = { khans: [{ code: '1204' }] }) =>
  new ExtractService({ get: async () => dataset } as unknown as ReferenceService);
const fetchMock = vi.fn();
const answer = (body: unknown, status = 200) => fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('EXTRACT_API_KEY', TOKEN);
  vi.stubEnv('EXTRACT_API_URL', '');
  warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('ExtractService', () => {
  it('sends only the text, with Khmer digits as 0-9, and the token in its header', async () => {
    answer(draft);
    expect(await service().draft(TEXT)).toEqual(draft);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://f5-ai.onrender.com/extract');
    expect(JSON.parse(init.body as string)).toEqual({ text: 'ដី 90 ម៉ែត្រការ៉េ នៅទួលគោក' });
    expect(init.headers).toMatchObject({ 'X-F5-Token': TOKEN });
    expect(init.redirect).toBe('error');
    expect(warn).not.toHaveBeenCalled();
  });

  it('makes no call without a token or reference data', async () => {
    expect(await service(null).draft(TEXT)).toBeNull();
    vi.stubEnv('EXTRACT_API_KEY', '');
    expect(await service().draft(TEXT)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['a refused token', () => answer({ detail: 'Invalid team token' }, 401)],
    ['a server error', () => answer({}, 500)],
    ['an injected record ID', () => answer({ ...draft, odc_id: 191 })],
    ['an unknown khan', () => answer({ ...draft, khan_code: '9999' })],
    ['a page instead of JSON', () => fetchMock.mockResolvedValue(new Response('<html>'))],
    ['no connection', () => fetchMock.mockRejectedValue(new TypeError('fetch failed'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('gives no draft after %s, and logs neither the text nor the token', async (_name, arrange) => {
    arrange();
    expect(await service().draft(TEXT)).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(warn.mock.calls);
    expect(logged).not.toContain('ម៉ែត្រ');
    expect(logged).not.toContain(TOKEN);
  });
});
