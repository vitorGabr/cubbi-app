export type ComposerSurfaceKind = 'glass' | 'blur' | 'solid';

export function composerSurfaceFor(liquidGlass: boolean, os: string): ComposerSurfaceKind {
  if (liquidGlass) return 'glass';
  if (os === 'ios') return 'blur';
  return 'solid';
}
