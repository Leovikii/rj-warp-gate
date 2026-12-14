export function formatFileSize(bytes: number | null): string | null {
  if (bytes === null || bytes < 0) return null;
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${Math.round(value * 100) / 100}${units[index]}`;
}
