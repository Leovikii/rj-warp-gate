import { AppError } from '../../domain/errors';

export interface TextClipboard {
  writeText(value: string): Promise<void>;
}

export class GmTextClipboard implements TextClipboard {
  async writeText(value: string): Promise<void> {
    if (typeof GM_setClipboard === 'function') {
      try {
        return await GM_setClipboard(value, 'text');
      } catch {
        // Try the browser clipboard when the userscript manager denies access.
      }
    }
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(value);
    throw new AppError('network', 'Clipboard unavailable');
  }
}
