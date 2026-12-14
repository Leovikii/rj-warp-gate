import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { Window } from 'happy-dom';

// Exercise Vite's emitted JSX, independently of Vitest's source transforms.
test('built userscript opens the DLsite popup', async t => {
  const script = readFileSync(new URL('../dist/rj-warp-gate.user.js', import.meta.url), 'utf8');
  const page = new Window({ url: 'https://www.dlsite.com/test?RJ123456' });
  Object.assign(page, {
    GM_getValue: (_key: string, fallback: unknown) => fallback,
    GM_setValue: () => {},
    GM_listValues: () => [],
    GM_xmlhttpRequest: () => ({ abort() {} }),
  });

  try {
    await page.happyDOM.waitUntilComplete();
    runInNewContext(script, page);
    const button = page.document.querySelector('button.rwg-fab');
    assert.ok(button instanceof page.HTMLButtonElement, 'Built script must render the DLsite FAB');
    button.click();
    await t.waitFor(() => assert.ok(page.document.querySelector('.rwg-popup')), { timeout: 2000 });
  } finally {
    await page.happyDOM.close();
  }
});
