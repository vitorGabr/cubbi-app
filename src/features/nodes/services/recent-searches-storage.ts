import { File, Paths } from 'expo-file-system';

const FILE_NAME = 'recent-searches.json';

function recentSearchesFile(): File {
  return new File(Paths.document, FILE_NAME);
}

export async function loadRecentSearches(): Promise<string[]> {
  try {
    const file = recentSearchesFile();
    if (!file.exists) {
      return [];
    }
    const parsed: unknown = JSON.parse(await file.text());
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function saveRecentSearches(list: string[]): void {
  try {
    recentSearchesFile().write(JSON.stringify(list));
  } catch {}
}
