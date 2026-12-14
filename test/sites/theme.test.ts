import { afterEach, expect, it, vi } from 'vitest';
import { initThemeManager } from '../../src/common/theme';

afterEach(() => { vi.unstubAllGlobals(); });

it('handles missing GM storage and applies a saved theme synchronously', () => {
  vi.stubGlobal('location', { hostname: 'www.south-plus.net' });
  expect(() => initThemeManager()).not.toThrow();
  const enabled = () => document.documentElement.classList.contains('rj-warp-gate-dark-mode');
  expect(enabled()).toBe(false);
  vi.stubGlobal('GM_getValue', () => true);
  vi.stubGlobal('GM_setValue', vi.fn());
  const unregister = vi.fn();
  const register = vi.fn((_name: string, _callback: () => void) => 'menu-id');
  vi.stubGlobal('GM_registerMenuCommand', register);
  vi.stubGlobal('GM_unregisterMenuCommand', unregister);
  initThemeManager();
  expect(enabled()).toBe(true);
  register.mock.calls[0][1]();
  expect(enabled()).toBe(false);
  expect(unregister).toHaveBeenCalledWith('menu-id');
});
