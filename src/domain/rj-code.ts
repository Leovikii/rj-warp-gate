export type RjCode = string & { readonly __brand: 'RjCode' };

const searchPattern = /(?:R[JE]|[VB]J)\d{6}(?:\d{2})?/i;
const RJ_CODE_PATTERN = new RegExp('^' + searchPattern.source + '$', 'i');

export function hasRjCode(input: string): boolean {
  return searchPattern.test(input);
}

export function matchRjCodes(input: string) {
  return input.matchAll(new RegExp(searchPattern.source, 'gi'));
}

export function parseRjCode(input: string): RjCode | null {
  const normalized = input.trim().toUpperCase();
  return RJ_CODE_PATTERN.test(normalized) ? (normalized as RjCode) : null;
}

export function findRjCodes(input: string): RjCode[] {
  const unique = new Set<RjCode>();
  for (const [match] of matchRjCodes(input)) {
    const code = parseRjCode(match);
    if (code) unique.add(code);
  }
  return [...unique];
}

