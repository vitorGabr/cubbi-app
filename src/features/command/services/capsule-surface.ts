export type CapsuleSurface = 'glass' | 'blur' | 'solid';

type NativeEffects = {
  liquidGlass: boolean;
  blur: boolean;
  reduceTransparency?: boolean;
};

export function capsuleSurfaceFor({
  liquidGlass,
  blur,
  reduceTransparency,
}: NativeEffects): CapsuleSurface {
  if (reduceTransparency) return 'solid';
  if (liquidGlass) return 'glass';
  if (blur) return 'blur';
  return 'solid';
}
