export function normalizeForSearch(input: string): string {
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .trim();
}

export function matchesSearch(haystack: string[], query: string): boolean {
  const q = normalizeForSearch(query);
  if (!q) return true;
  return haystack.some((item) => normalizeForSearch(item).includes(q));
}
