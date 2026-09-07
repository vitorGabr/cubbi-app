import type { Icon3DName, Icon3DVariant } from '@/shared/components/ui/icon-3d/icon-3d.catalog';

type Icon3DAssets = Record<Icon3DVariant, number>;

// `require` estático é obrigatório para o Metro empacotar cada variante.
const registry: Record<Icon3DName, Icon3DAssets> = {
  adicionar: {
    small: require('@/assets/icons-3d/256/adicionar.webp'),
    large: require('@/assets/icons-3d/768/adicionar.webp'),
  },
  banheiro: {
    small: require('@/assets/icons-3d/256/banheiro.webp'),
    large: require('@/assets/icons-3d/768/banheiro.webp'),
  },
  'bloco-de-notas': {
    small: require('@/assets/icons-3d/256/bloco-de-notas.webp'),
    large: require('@/assets/icons-3d/768/bloco-de-notas.webp'),
  },
  cabide: {
    small: require('@/assets/icons-3d/256/cabide.webp'),
    large: require('@/assets/icons-3d/768/cabide.webp'),
  },
  'caixa-aberta': {
    small: require('@/assets/icons-3d/256/caixa-aberta.webp'),
    large: require('@/assets/icons-3d/768/caixa-aberta.webp'),
  },
  'caixa-com-lupa': {
    small: require('@/assets/icons-3d/256/caixa-com-lupa.webp'),
    large: require('@/assets/icons-3d/768/caixa-com-lupa.webp'),
  },
  'caixa-de-ferramentas': {
    small: require('@/assets/icons-3d/256/caixa-de-ferramentas.webp'),
    large: require('@/assets/icons-3d/768/caixa-de-ferramentas.webp'),
  },
  cama: {
    small: require('@/assets/icons-3d/256/cama.webp'),
    large: require('@/assets/icons-3d/768/cama.webp'),
  },
  camera: {
    small: require('@/assets/icons-3d/256/camera.webp'),
    large: require('@/assets/icons-3d/768/camera.webp'),
  },
  carro: {
    small: require('@/assets/icons-3d/256/carro.webp'),
    large: require('@/assets/icons-3d/768/carro.webp'),
  },
  'chave-de-boca': {
    small: require('@/assets/icons-3d/256/chave-de-boca.webp'),
    large: require('@/assets/icons-3d/768/chave-de-boca.webp'),
  },
  chave: {
    small: require('@/assets/icons-3d/256/chave.webp'),
    large: require('@/assets/icons-3d/768/chave.webp'),
  },
  confirmacao: {
    small: require('@/assets/icons-3d/256/confirmacao.webp'),
    large: require('@/assets/icons-3d/768/confirmacao.webp'),
  },
  etiqueta: {
    small: require('@/assets/icons-3d/256/etiqueta.webp'),
    large: require('@/assets/icons-3d/768/etiqueta.webp'),
  },
  'fone-de-ouvido': {
    small: require('@/assets/icons-3d/256/fone-de-ouvido.webp'),
    large: require('@/assets/icons-3d/768/fone-de-ouvido.webp'),
  },
  'galeria-de-imagens': {
    small: require('@/assets/icons-3d/256/galeria-de-imagens.webp'),
    large: require('@/assets/icons-3d/768/galeria-de-imagens.webp'),
  },
  livro: {
    small: require('@/assets/icons-3d/256/livro.webp'),
    large: require('@/assets/icons-3d/768/livro.webp'),
  },
  lapis: {
    small: require('@/assets/icons-3d/256/lapis.webp'),
    large: require('@/assets/icons-3d/768/lapis.webp'),
  },
  lixeira: {
    small: require('@/assets/icons-3d/256/lixeira.webp'),
    large: require('@/assets/icons-3d/768/lixeira.webp'),
  },
  localizacao: {
    small: require('@/assets/icons-3d/256/localizacao.webp'),
    large: require('@/assets/icons-3d/768/localizacao.webp'),
  },
  'mala-de-viagem': {
    small: require('@/assets/icons-3d/256/mala-de-viagem.webp'),
    large: require('@/assets/icons-3d/768/mala-de-viagem.webp'),
  },
  panela: {
    small: require('@/assets/icons-3d/256/panela.webp'),
    large: require('@/assets/icons-3d/768/panela.webp'),
  },
  sofa: {
    small: require('@/assets/icons-3d/256/sofa.webp'),
    large: require('@/assets/icons-3d/768/sofa.webp'),
  },
};

export function icon3DSource(name: Icon3DName, variant: Icon3DVariant): number {
  return registry[name][variant];
}
