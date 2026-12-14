import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../../src/domain/errors';
import { parseRjCode } from '../../src/domain/rj-code';
import { QueryCache } from '../../src/infrastructure/cache/query-cache';
import { QueryClient } from '../../src/infrastructure/cache/query-client';
import type { HttpClient, HttpRequest, HttpResponse } from '../../src/infrastructure/http/http-client';
import { MemoryKeyValueStorage } from '../../src/infrastructure/storage/key-value-storage';
import { AsmrOneResourceProvider } from '../../src/providers/asmr-one/resource-provider';
import { DlsiteMetadataProvider } from '../../src/providers/dlsite/metadata-provider';

class FakeHttpClient implements HttpClient {
  readonly request = vi.fn(async (request: HttpRequest): Promise<HttpResponse> => {
    const api2 = request.url.includes('product.json');
    return {
      status: 200,
      statusText: 'OK',
      finalUrl: request.url,
      headers: '',
      text: JSON.stringify(api2
        ? [{ work_name: 'Work', work_type: 'SOU', dl_count: 1 }]
        : { RJ123456: { work_name: 'Work', dl_count: 2 } }),
    };
  });
}

describe('DlsiteMetadataProvider', () => {
  it('reuses prefetched API2 data when the user opens the popup', async () => {
    const http = new FakeHttpClient();
    const provider = new DlsiteMetadataProvider(
      http,
      new QueryClient(new QueryCache(new MemoryKeyValueStorage())),
    );
    const code = parseRjCode('RJ123456')!;

    await provider.prefetchWork(code);
    const work = await provider.getWork(code);

    expect(work.sales).toBe(1);
    expect(http.request).toHaveBeenCalledTimes(2);
    expect(http.request.mock.calls.filter(([request]) => request.url.includes('product.json'))).toHaveLength(1);
  });
});

it('starts both APIs before either resolves and labels all stages', async () => {
  const http = new FakeHttpClient();
  const queries = new QueryClient(new QueryCache(new MemoryKeyValueStorage()));
  const code = parseRjCode('RJ123456')!;
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  const original = http.request.getMockImplementation()!;
  http.request.mockImplementation(async (request) => {
    await pending;
    return original(request);
  });
  const result = new DlsiteMetadataProvider(http, queries).getWork(code);
  await vi.waitFor(() => expect(http.request).toHaveBeenCalledTimes(2));
  release();
  expect((await result).sales).toBe(1);
  await new AsmrOneResourceProvider(http, queries).search(code);
  expect(http.request.mock.calls.map(([request]) => request.diagnosticLabel).sort())
    .toEqual(['asmr-one.work', 'dlsite.api1', 'dlsite.api2']);
});

it.each(['empty', 'failed', 'valid', 'aborted'])('handles API2 404 with %s API1 data', async (mode) => {
  const http = new FakeHttpClient();
  http.request.mockImplementation(async ({ url }) => {
    const api2 = url.includes('product.json');
    if (!api2 && mode === 'aborted') throw new AppError('aborted', 'Canceled');
    return {
      status: api2 ? 404 : mode === 'failed' ? 503 : 200,
      statusText: '', finalUrl: url, headers: '',
      text: mode === 'valid' ? '{"RJ123456":{"work_name":"Fallback"}}' : '{}',
    };
  });
  const provider = new DlsiteMetadataProvider(http, new QueryClient(new QueryCache(new MemoryKeyValueStorage())));
  const result = provider.getWork(parseRjCode('RJ123456')!);
  if (mode === 'valid') {
    await expect(result).resolves.toMatchObject({ title: 'Fallback' });
  } else if (mode === 'aborted') {
    await expect(result).rejects.toMatchObject({ kind: 'aborted' });
  } else {
    await expect(result).rejects.toMatchObject({ kind: 'not-found', status: 404 });
  }
});
