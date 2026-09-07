/**
 * Catálogo dos ícones 3D: chaves em pt-BR iguais aos nomes dos arquivos em
 * `assets/icons-3d`. Este módulo é puro (sem `require` de imagem) para poder ser
 * testado e usado em lógica de domínio; o mapa de assets fica em `icon-3d.registry.ts`.
 * Ícone novo: rode `bun run icons:optimize`, acrescente a chave aqui e no registro.
 */
export const ICON_3D_NAMES = [
  'adicionar',
  'banheiro',
  'bloco-de-notas',
  'cabide',
  'caixa-aberta',
  'caixa-com-lupa',
  'caixa-de-ferramentas',
  'cama',
  'camera',
  'carro',
  'chave-de-boca',
  'chave',
  'confirmacao',
  'etiqueta',
  'fone-de-ouvido',
  'galeria-de-imagens',
  'lapis',
  'lixeira',
  'livro',
  'localizacao',
  'mala-de-viagem',
  'panela',
  'sofa',
] as const;

export type Icon3DName = (typeof ICON_3D_NAMES)[number];

export const ICON_3D_VARIANTS = {
  small: 256,
  large: 768,
} as const;

export type Icon3DVariant = keyof typeof ICON_3D_VARIANTS;

export function isIcon3DName(value: unknown): value is Icon3DName {
  return typeof value === 'string' && (ICON_3D_NAMES as readonly string[]).includes(value);
}

/**
 * Ícones que o usuário pode escolher para um ambiente, cada um com a cor pastel do card.
 * Os demais ícones do catálogo são de interface (câmera, etiqueta, confirmação...) e não
 * aparecem no seletor. Ambiente sem ícone (dados anteriores à v2) usa `caixa-aberta`.
 */
export const ENVIRONMENT_ICONS = [
  { name: 'cama', tint: 'blue' },
  { name: 'panela', tint: 'peach' },
  { name: 'cabide', tint: 'mint' },
  { name: 'chave-de-boca', tint: 'yellow' },
  { name: 'sofa', tint: 'teal' },
  { name: 'carro', tint: 'slate' },
  { name: 'mala-de-viagem', tint: 'sand' },
  { name: 'caixa-de-ferramentas', tint: 'orange' },
  { name: 'banheiro', tint: 'sky' },
  { name: 'livro', tint: 'rose' },
  { name: 'caixa-aberta', tint: 'sand' },
] as const satisfies ReadonlyArray<{ name: Icon3DName; tint: string }>;

export type EnvironmentIconName = (typeof ENVIRONMENT_ICONS)[number]['name'];
export type EnvironmentTint = (typeof ENVIRONMENT_ICONS)[number]['tint'];

export const DEFAULT_ENVIRONMENT_ICON: EnvironmentIconName = 'caixa-aberta';

export function environmentIconFor(value: unknown): EnvironmentIconName {
  return ENVIRONMENT_ICONS.find((entry) => entry.name === value)?.name ?? DEFAULT_ENVIRONMENT_ICON;
}

export function environmentTintFor(name: EnvironmentIconName): EnvironmentTint {
  return ENVIRONMENT_ICONS.find((entry) => entry.name === name)?.tint ?? 'sand';
}
