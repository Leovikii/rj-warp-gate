import type { RjCode } from '../../domain/rj-code';
import type { WorkSummary } from '../../domain/work';
import { AppError } from '../../domain/errors';
import { cacheKeys } from '../../infrastructure/cache/cache-keys';
import type { QueryClient } from '../../infrastructure/cache/query-client';
import { assertHttpSuccess, parseJson, type HttpClient } from '../../infrastructure/http/http-client';
import type { MetadataProvider, QueryContext } from '../../services/provider';
import { mergeDlsiteApi1, parseDlsiteApi1Payload, parseDlsiteApi2Payload } from './parser';

export class DlsiteMetadataProvider implements MetadataProvider {
  readonly id = 'dlsite';

  constructor(
    private readonly http: HttpClient,
    private readonly queries: QueryClient,
  ) {}

  supports(_code: RjCode): boolean {
    return true;
  }

  async getWork(code: RjCode, context: QueryContext = {}): Promise<WorkSummary> {
    const key = cacheKeys.work(code);
    return this.queries.query(key, async () => {
      const [api2, api1] = await Promise.allSettled([
        this.getApi2(code, context),
        this.getApi1(code, context),
      ]);
      for (const result of [api2, api1]) {
        if (result.status === 'rejected' && result.reason instanceof AppError
          && result.reason.kind === 'aborted') throw result.reason;
      }
      if (api2.status === 'fulfilled') {
        return api1.status === 'fulfilled' ? mergeDlsiteApi1(api2.value, api1.value) : api2.value;
      }
      try {
        if (api1.status === 'rejected') throw api1.reason;
        return parseDlsiteApi1Payload(api1.value, code);
      } catch (error) {
        if (api2.reason instanceof AppError && api2.reason.kind === 'not-found') throw api2.reason;
        throw error;
      }
    }, { force: context.force, ttlMs: 6 * 60 * 60_000 });
  }

  async prefetchWork(code: RjCode, context: QueryContext = {}): Promise<void> {
    await this.getApi2(code, { ...context, priority: 'prefetch' });
  }

  isWorkCached(code: RjCode): Promise<boolean> {
    return this.queries.hasCached(cacheKeys.api2(code));
  }

  private async getApi2(code: RjCode, context: QueryContext): Promise<WorkSummary> {
    const key = cacheKeys.api2(code);
    return this.queries.query(key, async () => {
      const response = assertHttpSuccess(await this.http.request({
        diagnosticLabel: 'dlsite.api2',
        url: `https://www.dlsite.com/maniax/api/=/product.json?workno=${code}`,
        timeoutMs: context.priority === 'prefetch' ? 6_000 : 10_000,
        signal: context.signal,
      }));
      return parseDlsiteApi2Payload(parseJson<unknown>(response), code);
    }, { force: context.force, ttlMs: 24 * 60 * 60_000 });
  }

  private async getApi1(code: RjCode, context: QueryContext): Promise<unknown> {
    const response = assertHttpSuccess(await this.http.request({
      diagnosticLabel: 'dlsite.api1',
      url: `https://www.dlsite.com/maniax/product/info/ajax?product_id=${code}&cdn_cache_min=1`,
      timeoutMs: context.priority === 'prefetch' ? 6_000 : 10_000,
      signal: context.signal,
    }));
    return parseJson<unknown>(response);
  }
}
