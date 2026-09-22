import { t } from '@/shared/i18n/translate';

export const ICON_3D_NAMES = [
  'pilhas',
  'controle-remoto',
  'guarda-chuva',
  'mochila',
  'tenis',
  'tesoura',
  'lanterna',
  'kit-de-costura',
  'remedios',
  'documentos',
  'carregador',
  'oculos',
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
  'lembrete',
  'resumo-da-casa',
] as const;

export type Icon3DName = (typeof ICON_3D_NAMES)[number];

/**
 * Resoluções disponíveis de cada ícone, em pixels. O expo-image decodifica
 * assets locais na resolução intrínseca do arquivo, então a variante escolhida
 * é o tamanho real do bitmap em memória (largura × altura × 4 bytes).
 */
export const ICON_3D_VARIANTS = [96, 256, 384, 768] as const;

export type Icon3DVariant = (typeof ICON_3D_VARIANTS)[number];

export function isIcon3DName(value: unknown): value is Icon3DName {
  return typeof value === 'string' && (ICON_3D_NAMES as readonly string[]).includes(value);
}

export function icon3DLabel(name: Icon3DName): string {
  return t(`ui:icons3d.${name}`);
}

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
