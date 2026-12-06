export const ART_VARIANTS = [128, 256, 512, 768] as const;

export type ArtVariant = (typeof ART_VARIANTS)[number];

export const BIBI_POSES = [
  'neutra',
  'oi',
  'procurando',
  'comemorando',
  'ouvindo',
  'surpresa',
  'piscando',
] as const;

export type BibiPose = (typeof BIBI_POSES)[number];

export const ILLUSTRATIONS = ['caixa-vazia', 'nada-encontrado', 'sem-internet'] as const;

export type IllustrationName = (typeof ILLUSTRATIONS)[number];

export const ENVIRONMENT_ARTS = [
  'quarto',
  'cozinha',
  'sala',
  'garagem',
  'escritorio',
  'closet',
  'gaveta',
] as const;

export type EnvironmentArtName = (typeof ENVIRONMENT_ARTS)[number];

export const ART_GROUPS = {
  bibi: BIBI_POSES,
  empty: ILLUSTRATIONS,
  environments: ENVIRONMENT_ARTS,
} as const;

export function artVariantFor(points: number, density: number): ArtVariant {
  const required = points * density;
  return (
    ART_VARIANTS.find((variant) => variant >= required) ?? ART_VARIANTS[ART_VARIANTS.length - 1]
  );
}
