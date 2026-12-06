export const SEARCH_QUERY_MAX_LENGTH = 200;

export function searchTextFromParam(param: string | string[] | undefined): string {
  const value = Array.isArray(param) ? param[0] : param;
  return (value ?? '').slice(0, SEARCH_QUERY_MAX_LENGTH);
}
