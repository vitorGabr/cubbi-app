const COMBINING_MARKS = /[\u0300-\u036F]/g;

export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(COMBINING_MARKS, '').toLowerCase().trim();
}
