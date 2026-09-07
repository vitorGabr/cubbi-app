import type { EnvironmentTint } from '@/shared/components/ui/icon-3d/icon-3d.catalog';

// Classes estáticas: o scanner do Tailwind não resolve `bg-tint-${tint}` montado em runtime.
export const tintBackgroundClass: Record<EnvironmentTint, string> = {
  blue: 'bg-tint-blue',
  peach: 'bg-tint-peach',
  mint: 'bg-tint-mint',
  yellow: 'bg-tint-yellow',
  teal: 'bg-tint-teal',
  slate: 'bg-tint-slate',
  sand: 'bg-tint-sand',
  orange: 'bg-tint-orange',
  sky: 'bg-tint-sky',
  rose: 'bg-tint-rose',
};
