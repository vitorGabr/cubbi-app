import type { Icon3DName, Icon3DVariant } from '@/shared/components/ui/icon-3d/icon-3d.catalog';

type Icon3DAssets = Record<Icon3DVariant, number>;

const registry: Record<Icon3DName, Icon3DAssets> = {
  remedios: {
    small: require('@/assets/icons-3d/256/remedios.webp'),
    large: require('@/assets/icons-3d/768/remedios.webp'),
  },
  documentos: {
    small: require('@/assets/icons-3d/256/documentos.webp'),
    large: require('@/assets/icons-3d/768/documentos.webp'),
  },
  carregador: {
    small: require('@/assets/icons-3d/256/carregador.webp'),
    large: require('@/assets/icons-3d/768/carregador.webp'),
  },
  oculos: {
    small: require('@/assets/icons-3d/256/oculos.webp'),
    large: require('@/assets/icons-3d/768/oculos.webp'),
  },
  pilhas: {
    small: require('@/assets/icons-3d/256/pilhas.webp'),
    large: require('@/assets/icons-3d/768/pilhas.webp'),
  },
  'controle-remoto': {
    small: require('@/assets/icons-3d/256/controle-remoto.webp'),
    large: require('@/assets/icons-3d/768/controle-remoto.webp'),
  },
  'guarda-chuva': {
    small: require('@/assets/icons-3d/256/guarda-chuva.webp'),
    large: require('@/assets/icons-3d/768/guarda-chuva.webp'),
  },
  mochila: {
    small: require('@/assets/icons-3d/256/mochila.webp'),
    large: require('@/assets/icons-3d/768/mochila.webp'),
  },
  tenis: {
    small: require('@/assets/icons-3d/256/tenis.webp'),
    large: require('@/assets/icons-3d/768/tenis.webp'),
  },
  tesoura: {
    small: require('@/assets/icons-3d/256/tesoura.webp'),
    large: require('@/assets/icons-3d/768/tesoura.webp'),
  },
  lanterna: {
    small: require('@/assets/icons-3d/256/lanterna.webp'),
    large: require('@/assets/icons-3d/768/lanterna.webp'),
  },
  'kit-de-costura': {
    small: require('@/assets/icons-3d/256/kit-de-costura.webp'),
    large: require('@/assets/icons-3d/768/kit-de-costura.webp'),
  },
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
  lembrete: {
    small: require('@/assets/icons-3d/256/lembrete.webp'),
    large: require('@/assets/icons-3d/768/lembrete.webp'),
  },
};

export function icon3DSource(name: Icon3DName, variant: Icon3DVariant): number {
  return registry[name][variant];
}
