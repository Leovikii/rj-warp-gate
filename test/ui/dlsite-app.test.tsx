import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import wordmark from '../../assets/wordmark.svg';
import { ResourceController } from '../../src/application/resource-controller';
import { localize, localizeError } from '../../src/config/localization';
import { AppError } from '../../src/domain/errors';
import { parseRjCode } from '../../src/domain/rj-code';
import { MemoryKeyValueStorage } from '../../src/infrastructure/storage/key-value-storage';
import type { TextClipboard } from '../../src/infrastructure/gm/clipboard';
import { ProviderRegistry } from '../../src/services/provider-registry';
import { sourceStatus } from '../../src/ui/dlsite/source-status';
import { DlsiteApp } from '../../src/ui/dlsite/app';
import type { ResourceResult } from '../../src/domain/work';

const code = parseRjCode('RJ123456')!;
const dialogLabel = `RJ Warp Gate · Search Results · ${code}`;

const countLabel = (count: number) => localize('result_count').replace('{count}', String(count));
const fabLabel = (sp: string, asmr?: string) =>
  'RJ Warp Gate · South Plus · ' + sp + (asmr ? ' · ASMR ONE · ' + asmr : '');

beforeEach(() => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
});

afterEach(cleanup);

function renderApp(search: () => Promise<ResourceResult[]>, hasDiagnostics = true) {
  const registry = new ProviderRegistry().registerResource({
    id: 'southplus',
    displayName: 'South Plus',
    supports: () => true,
    search,
  });
  const controller = new ResourceController(registry);
  const clipboard: TextClipboard = { writeText: vi.fn(async () => undefined) };
  render(
    <DlsiteApp
      code={code}
      controller={controller}
      storage={new MemoryKeyValueStorage()}
      diagnostics={{
        hasEntries: () => hasDiagnostics,
        format: () => 'redacted diagnostic report',
      }}
      clipboard={clipboard}
    />,
  );
  return { controller, clipboard };
}

describe('DLsite app interactions', () => {
  it('opens the popup on hover and exposes retry after an error', async () => {
    const search = vi.fn<() => Promise<never[]>>(
      async () => { throw new AppError('unauthorized', 'Login required'); },
    );
    const { controller, clipboard } = renderApp(search);
    const trigger = await screen.findByRole('button', { name: fabLabel(localizeError('unauthorized')) });

    fireEvent.mouseEnter(trigger);

    expect(screen.getByRole('dialog', { name: dialogLabel })).toBeTruthy();
    expect(screen.queryByText('Login required')).toBeNull();
    expect(screen.getByText(localizeError('unauthorized')).parentElement?.textContent)
      .toBe(localizeError('unauthorized'));
    expect(screen.queryByRole('link', { name: localize('sign_in') })).toBeNull();
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog', { name: dialogLabel })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: localize('copy_diagnostics') }));
    await waitFor(() => expect(clipboard.writeText).toHaveBeenCalledWith('redacted diagnostic report'));
    expect(screen.getByRole('button', { name: localize('diagnostics_copied') })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: `South Plus · ${localize('click_to_retry')}` }));
    await waitFor(() => expect(search).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('dialog', { name: dialogLabel })).toBeTruthy();
    controller.dispose();
  });

  it('opens empty results on the first click without silently retrying', async () => {
    const search = vi.fn<() => Promise<never[]>>(async () => []);
    const { controller } = renderApp(search);
    const trigger = await screen.findByRole('button', { name: fabLabel(localize('no_resources')) });

    fireEvent.click(trigger);

    expect(screen.getByRole('dialog', { name: dialogLabel })).toBeTruthy();
    expect(search).toHaveBeenCalledOnce();
    controller.dispose();
  });

  it('retries only failed or empty providers and hides empty diagnostics', async () => {
    const southPlus = vi.fn<() => Promise<ResourceResult[]>>()
      .mockRejectedValueOnce(new AppError('rate-limited', 'Search cooldown'))
      .mockResolvedValueOnce([]);
    const asmrOne = vi.fn<() => Promise<ResourceResult[]>>(async () => [{
      id: 'asmr', providerId: 'asmr-one', title: 'ASMR ONE', url: 'https://asmr.test',
    }]);
    const registry = new ProviderRegistry()
      .registerResource({ id: 'southplus', displayName: 'South Plus', supports: () => true, search: southPlus })
      .registerResource({ id: 'asmr-one', displayName: 'ASMR ONE', supports: () => true, search: asmrOne });
    const controller = new ResourceController(registry);
    const clipboard: TextClipboard = { writeText: vi.fn(async () => undefined) };
    render(
      <DlsiteApp
        code={code}
        controller={controller}
        storage={new MemoryKeyValueStorage()}
        diagnostics={{ hasEntries: () => false, format: () => '' }}
        clipboard={clipboard}
      />,
    );

    const trigger = await screen.findByRole('button', { name: fabLabel(localize('search_queue_timeout'), localize('available')) });
    expect(screen.getByText('ASMR').closest('.rwg-fab__source--asmrone')).toBeTruthy();
    expect(trigger.querySelector('.rwg-fab__source--southplus')?.getAttribute('data-rwg-state')).toBe('error');
    fireEvent.mouseEnter(trigger);
    expect(screen.getByText(localize('search_queue_timeout'))).toBeTruthy();
    const asmrLink = screen.getByRole('link', { name: localize('go_to_asmrone') });
    expect(asmrLink.closest('.rwg-provider-section--asmrone')).toBeTruthy();
    expect(asmrLink.querySelector('.rwg-external-icon')).toBeTruthy();
    expect(screen.queryByText('↗')).toBeNull();
    expect(screen.queryByRole('button', { name: localize('copy_diagnostics') })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: `South Plus · ${localize('click_to_retry')}` }));
    await waitFor(() => expect(southPlus).toHaveBeenCalledTimes(2));

    expect(asmrOne).toHaveBeenCalledOnce();
    controller.dispose();
  });

  it('places an empty ASMR ONE retry beside its own provider row', async () => {
    const southPlus = vi.fn<() => Promise<ResourceResult[]>>(async () => [{
      id: 'forum', providerId: 'southplus', title: 'Forum result', url: 'https://forum.test',
    }]);
    const asmrOne = vi.fn<() => Promise<ResourceResult[]>>(async () => []);
    const registry = new ProviderRegistry()
      .registerResource({ id: 'southplus', displayName: 'South Plus', supports: () => true, search: southPlus })
      .registerResource({ id: 'asmr-one', displayName: 'ASMR ONE', supports: () => true, search: asmrOne });
    const controller = new ResourceController(registry);
    render(
      <DlsiteApp
        code={code}
        controller={controller}
        storage={new MemoryKeyValueStorage()}
        diagnostics={{ hasEntries: () => false, format: () => '' }}
        clipboard={{ writeText: vi.fn(async () => undefined) }}
      />,
    );

    const trigger = await screen.findByRole('button', { name: fabLabel(countLabel(1), localize('no_resources')) });
    fireEvent.click(trigger);
    const retry = screen.getByRole('button', { name: `ASMR ONE · ${localize('click_to_retry')}` });
    expect(retry.closest('.rwg-provider-section--asmrone')).toBeTruthy();
    expect(screen.queryByRole('button', { name: `South Plus · ${localize('click_to_retry')}` })).toBeNull();
    fireEvent.click(retry);
    await waitFor(() => expect(asmrOne).toHaveBeenCalledTimes(2));
    expect(southPlus).toHaveBeenCalledOnce();
    controller.dispose();
  });

  it('shows resource dates without time components', async () => {
    const search = vi.fn<() => Promise<ResourceResult[]>>(async () => [{
      id: '1',
      providerId: 'southplus',
      title: 'Forum result',
      url: 'https://example.test/result',
      author: 'Author',
      date: '2026-07-30 15:50',
    }]);
    const { controller } = renderApp(search);
    const trigger = await screen.findByRole('button', { name: fabLabel(countLabel(1)) });

    fireEvent.click(trigger);

    expect(screen.getByText('Author 2026-07-30')).toBeTruthy();
    expect(screen.queryByText(/15:50/u)).toBeNull();
    controller.dispose();
  });

  it('keeps multiple forum results inside the dedicated scrollable list', async () => {
    const longTitle = 'RJ01234567RJ07654321RJ01111111RJ02222222RJ03333333RJ04444444';
    const results = Array.from({ length: 12 }, (_, index): ResourceResult => ({
      id: String(index + 1),
      providerId: 'southplus',
      title: index === 0 ? longTitle : `Forum result ${index + 1}`,
      url: `https://example.test/result/${index + 1}`,
    }));
    const { controller } = renderApp(async () => results);
    const trigger = await screen.findByRole('button', { name: fabLabel(countLabel(12)) });

    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: dialogLabel });
    const list = screen.getByRole('list');
    expect(dialog.classList.contains('rwg-popup--resources')).toBe(true);
    for (const logo of [trigger.querySelector('.rwg-fab__brand'), dialog.querySelector('.rwg-popup__brand')]) {
      expect(logo?.getAttribute('src')).toBe(wordmark);
      expect(logo?.getAttribute('alt')).toBe('');
      expect(logo?.getAttribute('aria-hidden')).toBe('true');
    }
    expect(screen.queryByText('Search Result')).toBeNull();
    expect(dialog.querySelector('.rwg-popup__code')?.textContent).toBe(code);
    expect(list.closest('.rwg-results-scroll')).toBeTruthy();
    expect(list.parentElement?.querySelector('.rwg-results-scrollbar__thumb')).toBeTruthy();
    expect(list.classList.contains('rwg-results')).toBe(true);
    expect(list.querySelectorAll('li')).toHaveLength(12);
    expect(list.querySelectorAll('.rwg-external-icon')).toHaveLength(0);
    expect(screen.getByText('South Plus').closest('.rwg-provider-section--southplus')).toBeTruthy();
    expect(dialog.querySelector('.rwg-provider-count')?.textContent).toBe('12');
    expect(screen.getByText(longTitle)).toBeTruthy();
    controller.dispose();
  });

  it('uses a closable bottom-sheet interaction on mobile', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
    const search = vi.fn<() => Promise<ResourceResult[]>>(async () => []);
    const { controller } = renderApp(search);
    const trigger = await screen.findByRole('button', { name: fabLabel(localize('no_resources')) });

    fireEvent.click(trigger);

    expect(screen.getByRole('dialog', { name: dialogLabel })).toBeTruthy();
    expect(trigger.classList.contains('is-open')).toBe(true);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog', { name: dialogLabel })).toBeNull();
    controller.dispose();
  });
});

it('toggles once on a landscape FAB press including nested targets', async () => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 900 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 480 });
  const { controller } = renderApp(async () => []);
  const trigger = await screen.findByRole('button', { name: fabLabel(localize('no_resources')) });
  fireEvent.mouseEnter(trigger);
  expect(screen.queryByRole('dialog')).toBeNull();
  fireEvent.click(trigger);
  fireEvent.pointerDown(trigger.firstElementChild!);
  expect(screen.getByRole('dialog')).toBeTruthy();
  fireEvent.click(trigger);
  expect(screen.queryByRole('dialog')).toBeNull();
  controller.dispose();
});

it('temporarily raises the mobile FAB, hides it on short screens and restores it', async () => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
  let sheetHeight = 420;
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('rwg-popup') ? sheetHeight : 52;
  });
  const { controller } = renderApp(async () => []);
  const fab = await screen.findByRole('button', { name: fabLabel(localize('no_resources')) });
  const offset = () => fab.style.getPropertyValue('--rwg-sheet-offset');
  fireEvent.click(fab);
  expect(offset()).toBe('428px');
  expect(fab.hasAttribute('data-rwg-hidden')).toBe(false);

  sheetHeight = 196;
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 240 });
  fireEvent(window, new Event('resize'));
  expect(fab.hasAttribute('data-rwg-hidden')).toBe(true);
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
  fireEvent(window, new Event('resize'));
  expect(fab.hasAttribute('data-rwg-hidden')).toBe(false);
  expect(offset()).toBe('204px');
  fireEvent.click(fab);
  expect(offset()).toBe('');
  expect(fab.getAttribute('aria-expanded')).toBe('false');
  controller.dispose();
});

it('offers one mirror sign-in link and waits for manual retry', async () => {
  const actionUrl = 'https://www.spring-plus.net/login.php';
  const search = vi.fn<() => Promise<ResourceResult[]>>()
    .mockRejectedValueOnce(new AppError('unauthorized', 'Login required', { actionUrl }))
    .mockResolvedValueOnce([]);
  const { controller } = renderApp(search, false);
  fireEvent.click(await screen.findByRole('button', { name: fabLabel(localizeError('unauthorized')) }));
  const link = screen.getByRole('link', { name: localize('sign_in') });
  expect(link.getAttribute('href')).toBe(actionUrl);
  expect(link.getAttribute('target')).toBe('_blank');
  expect(link.getAttribute('rel')).toBe('noreferrer');
  expect(screen.queryByText(localizeError('unauthorized'))).toBeNull();
  expect(link.closest('.rwg-provider-heading')).toBeTruthy();
  expect(search).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: 'South Plus · ' + localize('click_to_retry') }));
  await screen.findByText(localize('no_resources'));
  expect(screen.queryByRole('link')).toBeNull();
  expect(search).toHaveBeenCalledTimes(2);
  controller.dispose();
});

it('ignores action URLs on other errors', async () => {
  const { controller } = renderApp(async () => {
    throw new AppError('timeout', 'internal', { actionUrl: 'https://www.south-plus.net/login.php' });
  });
  fireEvent.click(await screen.findByRole('button', { name: fabLabel(localizeError('timeout')) }));
  expect(screen.getByText(localizeError('timeout'))).toBeTruthy();
  expect(screen.queryByRole('link')).toBeNull();
  controller.dispose();
});

function renderSources(sp: () => Promise<ResourceResult[]>, asmr: () => Promise<ResourceResult[]>) {
  const controller = new ResourceController(new ProviderRegistry()
    .registerResource({ id: 'asmr-one', displayName: 'ASMR ONE', supports: (id) => id.startsWith('RJ'), search: asmr })
    .registerResource({ id: 'southplus', displayName: 'South Plus', supports: () => true, search: sp }));
  const storage = new MemoryKeyValueStorage();
  const view = (id: typeof code) => <DlsiteApp code={id} controller={controller} storage={storage}
    diagnostics={{ hasEntries: () => false, format: () => '' }} clipboard={{ writeText: vi.fn() }} />;
  const { rerender } = render(view(code));
  return (id: typeof code) => rerender(view(id));
}

const results = (count: number) => Array.from({ length: count }, (_, index) => ({
  providerId: 'southplus', id: String(index), title: 'Post ' + index, url: 'https://example.test/' + index,
}));
const listen = [{ providerId: 'asmr-one', id: 'audio', title: 'Audio', url: 'https://example.test/audio' }];

it.each(['forum', 'audio'])('shows independent progress when %s completes first', async (first) => {
  const forum = Promise.withResolvers<ResourceResult[]>();
  const audio = Promise.withResolvers<ResourceResult[]>();
  renderSources(() => forum.promise, () => audio.promise);
  const pending = localize('searching');
  const fab = await screen.findByRole('button', { name: fabLabel(pending, pending) });
  fireEvent.click(fab);
  const dialog = screen.getByRole('dialog');
  expect(dialog.querySelectorAll('[data-rwg-state="loading"]')).toHaveLength(2);
  if (first === 'forum') {
    forum.resolve(results(12));
    await screen.findByRole('button', { name: fabLabel(countLabel(12), pending) });
  } else {
    audio.resolve(listen);
    await screen.findByRole('button', { name: fabLabel(pending, localize('available')) });
  }
  expect(dialog.querySelectorAll('[data-rwg-state="loading"]')).toHaveLength(1);
  expect(dialog.querySelectorAll('[data-rwg-state="success"]')).toHaveLength(1);
  if (first === 'forum') audio.resolve(listen);
  else forum.resolve(results(12));
  await screen.findByRole('button', { name: fabLabel(countLabel(12), localize('available')) });
  expect(fab.querySelector('strong')?.textContent).toBe('12');
  expect(dialog.querySelector('.rwg-skeleton')).toBeNull();
});

it('separates login and failure and waits for both before retrying', async () => {
  const audio = Promise.withResolvers<ResourceResult[]>();
  const forum = vi.fn(async () => results(1)).mockRejectedValueOnce(new AppError('unauthorized', 'offline', {
    actionUrl: 'https://www.south-plus.net/login.php',
  }));
  const asmr = vi.fn(() => audio.promise);
  renderSources(forum, asmr);
  const fab = await screen.findByRole('button', { name: fabLabel(localizeError('unauthorized'), localize('searching')) });
  fireEvent.click(fab);
  expect(screen.getByRole('link', { name: localize('sign_in') })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'South Plus · ' + localize('click_to_retry') })).toBeNull();
  audio.reject(new AppError('timeout', 'timeout'));
  await screen.findByRole('button', { name: fabLabel(localizeError('unauthorized'), localizeError('timeout')) });
  expect(fab.querySelector('[data-rwg-state="login"] svg rect')).toBeTruthy();
  expect(fab.querySelector('[data-rwg-state="error"] svg')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'South Plus · ' + localize('click_to_retry') }));
  await screen.findByRole('button', { name: fabLabel(countLabel(1), localizeError('timeout')) });
  expect(asmr).toHaveBeenCalledOnce();
});

it('renders both empty sources and their accessible states', async () => {
  renderSources(async () => [], async () => []);
  const empty = localize('no_resources');
  const fab = await screen.findByRole('button', { name: fabLabel(empty, empty) });
  expect(fab.querySelector('.rwg-fab__source--southplus')?.textContent).toBe('SP0');
  expect(fab.querySelector('.rwg-fab__source--asmrone svg')).toBeTruthy();
  fireEvent.click(fab);
  expect(screen.getAllByText(empty)).toHaveLength(2);
  expect(screen.getAllByRole('heading', { name: new RegExp(empty) })).toHaveLength(2);
  expect(screen.getByRole('dialog').querySelectorAll('.rwg-provider-dot[title]')).toHaveLength(2);
});

it.each(['RE', 'VJ', 'BJ'])('drops unsupported sources on switch to %s', async (prefix) => {
  const next = Promise.withResolvers<ResourceResult[]>();
  const forum = vi.fn(() => next.promise).mockResolvedValueOnce(results(3));
  const audio = vi.fn(async () => listen);
  const switchTo = renderSources(forum, audio);
  fireEvent.click(await screen.findByRole('button', { name: fabLabel(countLabel(3), localize('available')) }));
  switchTo(parseRjCode(prefix + '123456')!);
  expect(screen.queryByText('ASMR.one')).toBeNull();
  expect(screen.queryByText('ASMR')).toBeNull();
  expect(screen.queryByText('Post 0')).toBeNull();
  next.resolve([]);
  await screen.findByRole('button', { name: fabLabel(localize('no_resources')) });
  expect(audio).toHaveBeenCalledOnce();
});

it.each([999, 1000])('keeps the full count of %i accessible', async (count) => {
  renderApp(async () => results(count));
  const fab = await screen.findByRole('button', { name: fabLabel(countLabel(count)) });
  expect(fab.querySelector('strong')?.textContent).toBe(count === 999 ? '999' : '999+');
  expect(fab.querySelector('[title]')?.getAttribute('title')).toContain(String(count));
});

it('does not offer forum login for ASMR access errors', async () => {
  renderSources(async () => [], async () => {
    throw new AppError('unauthorized', 'Denied', { actionUrl: 'https://example.test/login' });
  });
  const fab = await screen.findByRole('button', { name: fabLabel(localize('no_resources'), localize('access_denied')) });
  fireEvent.click(fab);
  expect(screen.queryByRole('link')).toBeNull();
  expect(fab.querySelector('.rwg-fab__source--asmrone')?.getAttribute('data-rwg-state')).toBe('error');
  expect(screen.getByText(localize('access_denied'))).toBeTruthy();
});

it('reserves supported sources without reporting an empty result before the query starts', () => {
  expect(sourceStatus('southplus', 'South Plus')).toMatchObject({
    status: 'idle', description: localize('pending'), retryable: false,
  });
  expect(sourceStatus('asmr-one', 'ASMR ONE').status).toBe('idle');
});
