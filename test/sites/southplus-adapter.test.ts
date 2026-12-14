import { PopupController } from '../../src/application/popup-controller';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { enhanceSouthPlusNode, initSouthPlus, setSouthPlusMobileLayoutClass } from '../../src/sites/southplus/adapter';

describe('South Plus DOM enhancer', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    setSouthPlusMobileLayoutClass(false);
  });

  it('scopes the forum overflow repair to the mobile layout class', () => {
    setSouthPlusMobileLayoutClass(true);
    expect(document.documentElement.classList.contains('rwg-southplus-mobile-layout')).toBe(true);
    setSouthPlusMobileLayoutClass(false);
    expect(document.documentElement.classList.contains('rwg-southplus-mobile-layout')).toBe(false);
  });

  it('linkifies plain text without touching editable fields', () => {
    document.body.innerHTML = '<p>作品 RJ123456 与 VJ12345678</p><textarea>RJ999999</textarea>';
    enhanceSouthPlusNode(document.body);
    expect(document.querySelectorAll('.rwg-rj-link')).toHaveLength(2);
    expect(document.querySelector('.rwg-rj-link')?.getAttribute('data-rwg-code')).toBe('RJ123456');
    expect(document.querySelector('textarea')?.value).toBe('RJ999999');
  });

  it('preserves the href and target of existing DLsite links', () => {
    document.body.innerHTML = '<a target="_blank" href="https://www.dlsite.com/maniax/work/=/product_id/RJ123456.html">DLsite</a>';
    const anchor = document.querySelector('a')!;
    const originalHref = anchor.href;
    enhanceSouthPlusNode(document.body);
    expect(anchor.href).toBe(originalHref);
    expect(anchor.target).toBe('_blank');
    expect(anchor.classList.contains('rwg-rj-link')).toBe(true);
  });

  it('is idempotent when scanning an already enhanced subtree', () => {
    document.body.innerHTML = '<p>RJ123456</p>';
    enhanceSouthPlusNode(document.body);
    enhanceSouthPlusNode(document.body);
    expect(document.querySelectorAll('.rwg-rj-link')).toHaveLength(1);
    expect(document.body.textContent).toBe('RJ123456');
  });
});

it('skips editable subtrees and direct text mutations and recognizes Taiwan links', () => {
  const link = '<a href="https://www.dlsite.com.tw/work/=/product_id/RJ123456.html?ref=RJ888888">work</a>';
  document.body.innerHTML = '<div contenteditable><b>RJ000001</b>' + link + '</div>' + link;
  const text = document.createTextNode('RJ654321');
  document.querySelector('b')?.append(text);
  enhanceSouthPlusNode(text);
  enhanceSouthPlusNode(document.body);
  expect(document.querySelectorAll('.rwg-rj-link')).toHaveLength(1);
  expect(document.body.lastElementChild?.getAttribute('data-rwg-code')).toBe('RJ123456');
});

it('keeps the popup open if a clicked control is removed before bubbling', () => {
  document.body.innerHTML = '<p>RJ123456</p>';
  const close = vi.spyOn(PopupController.prototype, 'unpinAndClose');
  const dispose = initSouthPlus();
  try {
    document.querySelector<HTMLElement>('.rwg-rj-link')?.click();
    const button = document.createElement('button');
    document.getElementById('rwg-southplus-root')?.append(button);
    button.onclick = (event) => {
      // Browsers retain the dispatch path. Happy DOM rebuilds it from live parents.
      const path = event.composedPath();
      button.remove();
      vi.spyOn(event, 'composedPath').mockReturnValue(path);
    };
    button.click();
    expect(close).not.toHaveBeenCalled();
    document.body.click();
    expect(close).toHaveBeenCalledOnce();
  } finally {
    dispose();
  }
});
