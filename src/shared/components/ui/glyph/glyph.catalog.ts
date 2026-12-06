import type { EnvironmentArtName } from '@/shared/components/ui/art/art.catalog';

export const GLYPH_NAMES = [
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

export type GlyphName = (typeof GLYPH_NAMES)[number];

export const TINTS = [
  'blue',
  'peach',
  'mint',
  'yellow',
  'teal',
  'slate',
  'sand',
  'orange',
  'sky',
  'rose',
] as const;

export type Tint = (typeof TINTS)[number];

export const GLYPH_TINTS: Record<GlyphName, Tint> = {
  pilhas: 'yellow',
  'controle-remoto': 'slate',
  'guarda-chuva': 'sky',
  mochila: 'orange',
  tenis: 'peach',
  tesoura: 'rose',
  lanterna: 'yellow',
  'kit-de-costura': 'rose',
  remedios: 'peach',
  documentos: 'blue',
  carregador: 'teal',
  oculos: 'slate',
  banheiro: 'sky',
  'bloco-de-notas': 'sand',
  cabide: 'rose',
  'caixa-aberta': 'sand',
  'caixa-com-lupa': 'mint',
  'caixa-de-ferramentas': 'orange',
  cama: 'blue',
  camera: 'slate',
  carro: 'yellow',
  'chave-de-boca': 'yellow',
  chave: 'yellow',
  confirmacao: 'mint',
  etiqueta: 'mint',
  'fone-de-ouvido': 'blue',
  'galeria-de-imagens': 'sky',
  lapis: 'sand',
  lixeira: 'slate',
  livro: 'teal',
  localizacao: 'mint',
  'mala-de-viagem': 'sand',
  panela: 'peach',
  sofa: 'mint',
  lembrete: 'yellow',
  'resumo-da-casa': 'teal',
};

export function isGlyphName(value: unknown): value is GlyphName {
  return typeof value === 'string' && (GLYPH_NAMES as readonly string[]).includes(value);
}

export function glyphTintFor(name: GlyphName): Tint {
  return GLYPH_TINTS[name];
}

export const ENVIRONMENT_ICONS = [
  { name: 'cama', art: 'quarto' },
  { name: 'panela', art: 'cozinha' },
  { name: 'sofa', art: 'sala' },
  { name: 'carro', art: 'garagem' },
  { name: 'livro', art: 'escritorio' },
  { name: 'cabide', art: 'closet' },
  { name: 'chave-de-boca', art: 'garagem' },
  { name: 'caixa-de-ferramentas', art: 'garagem' },
  { name: 'mala-de-viagem', art: 'closet' },
  { name: 'banheiro', art: null },
  { name: 'caixa-aberta', art: 'gaveta' },
] as const satisfies ReadonlyArray<{ name: GlyphName; art: EnvironmentArtName | null }>;

export type EnvironmentIconName = (typeof ENVIRONMENT_ICONS)[number]['name'];

export const DEFAULT_ENVIRONMENT_ICON: EnvironmentIconName = 'caixa-aberta';

export function environmentIconFor(value: unknown): EnvironmentIconName {
  return ENVIRONMENT_ICONS.find((entry) => entry.name === value)?.name ?? DEFAULT_ENVIRONMENT_ICON;
}

export function environmentArtFor(name: EnvironmentIconName): EnvironmentArtName | null {
  return ENVIRONMENT_ICONS.find((entry) => entry.name === name)?.art ?? null;
}
