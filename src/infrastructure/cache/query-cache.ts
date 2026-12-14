import { isQueryCacheKey } from './cache-keys';
import type { KeyValueStorage } from '../storage/key-value-storage';

export interface CacheEntry<T> {
  schemaVersion: number;
  createdAt: number;
  expiresAt: number;
  value: T;
}

const SCHEMA_VERSION = 1;

export class QueryCache {
  private readonly memory = new Map<string, CacheEntry<unknown>>();

  constructor(
    private readonly storage: KeyValueStorage,
    private readonly now: () => number = Date.now,
  ) {}

  async get<T>(key: string): Promise<T | undefined> {
    const memoryEntry = this.memory.get(key) as CacheEntry<T> | undefined;
    if (memoryEntry && this.valid(memoryEntry)) return memoryEntry.value;
    this.memory.delete(key);
    const stored = await this.storage.get<unknown>(key, undefined);
    const latest = this.memory.get(key);
    if (latest && this.valid(latest)) return latest.value as T;
    if (!this.valid(stored)) {
      if (stored !== undefined && !this.memory.has(key)) await this.storage.delete(key);
      return undefined;
    }
    this.memory.set(key, stored);
    return stored.value as T;
  }

  async set<T>(key: string, value: T, ttlMs: number): Promise<void> {
    const createdAt = this.now();
    const entry: CacheEntry<T> = {
      schemaVersion: SCHEMA_VERSION,
      createdAt,
      expiresAt: createdAt + Math.max(0, ttlMs),
      value,
    };
    this.memory.set(key, entry);
    await this.storage.set(key, entry);
  }

  async delete(key: string): Promise<void> {
    this.memory.delete(key);
    await this.storage.delete(key);
  }

  hasMemory(key: string): boolean {
    const entry = this.memory.get(key);
    return this.valid(entry);
  }

  private valid(entry: unknown): entry is CacheEntry<unknown> {
    if (!entry || typeof entry !== 'object' || !('value' in entry)) return false;
    const { schemaVersion, createdAt, expiresAt } = entry as Partial<CacheEntry<unknown>>;
    const now = this.now();
    return schemaVersion === SCHEMA_VERSION && entry.value !== undefined
      && typeof createdAt === 'number' && Number.isFinite(createdAt)
      && createdAt >= 0 && createdAt <= now + 5 * 60_000
      && typeof expiresAt === 'number' && Number.isFinite(expiresAt)
      && expiresAt > createdAt && expiresAt > now;
  }

  scheduleCleanup(schedule: (task: () => void) => void): void {
    let keys: string[] | undefined;
    const batch = async () => {
      keys ??= (await this.storage.list()).filter(isQueryCacheKey);
      for (const key of keys.splice(-20)) {
        const entry = await this.storage.get<unknown>(key, undefined);
        if (entry !== undefined && !this.valid(entry) && !this.hasMemory(key)) {
          await this.storage.delete(key);
        }
      }
      if (keys.length) schedule(run);
    };
    const run = () => { void batch().catch(() => {}); };
    schedule(run);
  }
}
