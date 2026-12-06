import type { Tint } from '@/shared/components/ui/glyph/glyph.catalog';

const AVATAR_TINTS: readonly Tint[] = ['blue', 'peach', 'yellow', 'mint', 'rose', 'sky', 'orange'];

export function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

export function avatarTintFor(name: string): Tint {
  const key = name.trim().toLowerCase();
  let hash = 0;
  for (const char of key) {
    hash = (hash * 31 + char.charCodeAt(0)) % 1_000_003;
  }
  return AVATAR_TINTS[hash % AVATAR_TINTS.length] ?? 'blue';
}
