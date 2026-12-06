export type CapsuleSurface = 'glass' | 'blur' | 'solid';

type NativeEffects = {
  liquidGlass: boolean;
  blur: boolean;
};

export function capsuleSurfaceFor({ liquidGlass, blur }: NativeEffects): CapsuleSurface {
  if (liquidGlass) return 'glass';
  if (blur) return 'blur';
  return 'solid';
}
