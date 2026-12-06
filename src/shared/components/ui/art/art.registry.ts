import type {
  ArtVariant,
  BibiPose,
  EnvironmentArtName,
  IllustrationName,
} from '@/shared/components/ui/art/art.catalog';

type ArtSources<Name extends string> = Record<Name, Record<ArtVariant, number>>;

export const bibiSources: ArtSources<BibiPose> = {
  neutra: {
    128: require('@/assets/art/bibi/128/neutra.webp'),
    256: require('@/assets/art/bibi/256/neutra.webp'),
    512: require('@/assets/art/bibi/512/neutra.webp'),
    768: require('@/assets/art/bibi/768/neutra.webp'),
  },
  oi: {
    128: require('@/assets/art/bibi/128/oi.webp'),
    256: require('@/assets/art/bibi/256/oi.webp'),
    512: require('@/assets/art/bibi/512/oi.webp'),
    768: require('@/assets/art/bibi/768/oi.webp'),
  },
  procurando: {
    128: require('@/assets/art/bibi/128/procurando.webp'),
    256: require('@/assets/art/bibi/256/procurando.webp'),
    512: require('@/assets/art/bibi/512/procurando.webp'),
    768: require('@/assets/art/bibi/768/procurando.webp'),
  },
  comemorando: {
    128: require('@/assets/art/bibi/128/comemorando.webp'),
    256: require('@/assets/art/bibi/256/comemorando.webp'),
    512: require('@/assets/art/bibi/512/comemorando.webp'),
    768: require('@/assets/art/bibi/768/comemorando.webp'),
  },
  ouvindo: {
    128: require('@/assets/art/bibi/128/ouvindo.webp'),
    256: require('@/assets/art/bibi/256/ouvindo.webp'),
    512: require('@/assets/art/bibi/512/ouvindo.webp'),
    768: require('@/assets/art/bibi/768/ouvindo.webp'),
  },
  surpresa: {
    128: require('@/assets/art/bibi/128/surpresa.webp'),
    256: require('@/assets/art/bibi/256/surpresa.webp'),
    512: require('@/assets/art/bibi/512/surpresa.webp'),
    768: require('@/assets/art/bibi/768/surpresa.webp'),
  },
  piscando: {
    128: require('@/assets/art/bibi/128/piscando.webp'),
    256: require('@/assets/art/bibi/256/piscando.webp'),
    512: require('@/assets/art/bibi/512/piscando.webp'),
    768: require('@/assets/art/bibi/768/piscando.webp'),
  },
};

export const illustrationSources: ArtSources<IllustrationName> = {
  'caixa-vazia': {
    128: require('@/assets/art/empty/128/caixa-vazia.webp'),
    256: require('@/assets/art/empty/256/caixa-vazia.webp'),
    512: require('@/assets/art/empty/512/caixa-vazia.webp'),
    768: require('@/assets/art/empty/768/caixa-vazia.webp'),
  },
  'nada-encontrado': {
    128: require('@/assets/art/empty/128/nada-encontrado.webp'),
    256: require('@/assets/art/empty/256/nada-encontrado.webp'),
    512: require('@/assets/art/empty/512/nada-encontrado.webp'),
    768: require('@/assets/art/empty/768/nada-encontrado.webp'),
  },
  'sem-internet': {
    128: require('@/assets/art/empty/128/sem-internet.webp'),
    256: require('@/assets/art/empty/256/sem-internet.webp'),
    512: require('@/assets/art/empty/512/sem-internet.webp'),
    768: require('@/assets/art/empty/768/sem-internet.webp'),
  },
};

export const environmentArtSources: ArtSources<EnvironmentArtName> = {
  quarto: {
    128: require('@/assets/art/environments/128/quarto.webp'),
    256: require('@/assets/art/environments/256/quarto.webp'),
    512: require('@/assets/art/environments/512/quarto.webp'),
    768: require('@/assets/art/environments/768/quarto.webp'),
  },
  cozinha: {
    128: require('@/assets/art/environments/128/cozinha.webp'),
    256: require('@/assets/art/environments/256/cozinha.webp'),
    512: require('@/assets/art/environments/512/cozinha.webp'),
    768: require('@/assets/art/environments/768/cozinha.webp'),
  },
  sala: {
    128: require('@/assets/art/environments/128/sala.webp'),
    256: require('@/assets/art/environments/256/sala.webp'),
    512: require('@/assets/art/environments/512/sala.webp'),
    768: require('@/assets/art/environments/768/sala.webp'),
  },
  garagem: {
    128: require('@/assets/art/environments/128/garagem.webp'),
    256: require('@/assets/art/environments/256/garagem.webp'),
    512: require('@/assets/art/environments/512/garagem.webp'),
    768: require('@/assets/art/environments/768/garagem.webp'),
  },
  escritorio: {
    128: require('@/assets/art/environments/128/escritorio.webp'),
    256: require('@/assets/art/environments/256/escritorio.webp'),
    512: require('@/assets/art/environments/512/escritorio.webp'),
    768: require('@/assets/art/environments/768/escritorio.webp'),
  },
  closet: {
    128: require('@/assets/art/environments/128/closet.webp'),
    256: require('@/assets/art/environments/256/closet.webp'),
    512: require('@/assets/art/environments/512/closet.webp'),
    768: require('@/assets/art/environments/768/closet.webp'),
  },
  gaveta: {
    128: require('@/assets/art/environments/128/gaveta.webp'),
    256: require('@/assets/art/environments/256/gaveta.webp'),
    512: require('@/assets/art/environments/512/gaveta.webp'),
    768: require('@/assets/art/environments/768/gaveta.webp'),
  },
};
