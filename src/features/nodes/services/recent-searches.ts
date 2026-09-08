export const MAX_RECENT_SEARCHES = 8;

export function pushRecentSearch(list: string[], term: string): string[] {
  const normalized = term.trim();
  if (!normalized) {
    return list;
  }
  const lower = normalized.toLocaleLowerCase('pt-BR');
  return [normalized, ...list.filter((item) => item.toLocaleLowerCase('pt-BR') !== lower)].slice(
    0,
    MAX_RECENT_SEARCHES,
  );
}

export function removeRecentSearch(list: string[], term: string): string[] {
  return list.filter((item) => item !== term);
}
