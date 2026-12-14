import { afterEach, expect, it, vi } from 'vitest';
import { GmTextClipboard } from '../../src/infrastructure/gm/clipboard';

afterEach(() => { vi.unstubAllGlobals(); });

it('falls back to the browser when GM is missing or rejects', async () => {
  const writeText = vi.fn();
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const clipboard = new GmTextClipboard();
  await clipboard.writeText('first');
  vi.stubGlobal('GM_setClipboard', vi.fn().mockRejectedValue(new Error()));
  await clipboard.writeText('second');
  expect(writeText.mock.calls).toEqual([['first'], ['second']]);
});
