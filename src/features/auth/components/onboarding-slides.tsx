import { Text, View } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { colors } from '@/shared/design/theme';
import { cn } from '@/shared/lib/cn';

export type OnboardingSlide = {
  key: string;
  title: string;
  description: string;
  illustration: () => React.JSX.Element;
};

// Ilustrações são composições de ícones 3D, não imagens: assim trocam de cor com os tokens
// e reaproveitam os assets que o app já carrega.
export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    key: 'photo',
    title: 'Fotografe e pronto',
    description: 'Tire uma foto do item na hora de guardar. Leva menos de 10 segundos.',
    illustration: PhotoIllustration,
  },
  {
    key: 'environments',
    title: 'Organize por ambiente',
    description:
      'Quarto, cozinha, garagem… crie os ambientes da sua casa e guarde cada item no lugar certo.',
    illustration: EnvironmentsIllustration,
  },
  {
    key: 'search',
    title: 'Encontre em segundos',
    description: 'Digite o nome e o Onde Tá mostra o ambiente e o lugar exato.',
    illustration: SearchIllustration,
  },
];

function Frame({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <View className={cn('aspect-square w-full overflow-hidden rounded-3xl', className)}>
      {children}
    </View>
  );
}

function PhotoIllustration() {
  return (
    <Frame className="bg-accent">
      <View className="absolute left-6 top-6 rounded-full bg-card px-4 py-2.5 shadow-card">
        <Text className="font-sans-bold text-[15px] text-primary">Foto salva</Text>
      </View>
      <View className="flex-1 items-center justify-center">
        <Icon3D name="camera" size={220} />
      </View>
      <View className="absolute bottom-10 right-10">
        <Icon3D name="chave" size={96} />
      </View>
    </Frame>
  );
}

const MINI_CARDS = [
  { icon: 'cama', label: 'Quarto', className: 'bg-tint-blue' },
  { icon: 'panela', label: 'Cozinha', className: 'bg-tint-peach' },
  { icon: 'cabide', label: 'Guarda-roupa', className: 'bg-tint-mint' },
  { icon: 'caixa-aberta', label: '+ Novo', className: 'bg-card', accent: true },
] as const;

function EnvironmentsIllustration() {
  return (
    <Frame className="bg-tint-yellow p-6">
      <View className="flex-1 flex-row flex-wrap gap-3">
        {MINI_CARDS.map((card) => (
          <View
            key={card.label}
            className={cn('items-center justify-center gap-3 rounded-2xl', card.className)}
            style={{ width: '47%', height: '47%' }}>
            <Icon3D name={card.icon} size={64} />
            <Text
              className={cn(
                'font-sans-bold text-[15px]',
                'accent' in card && card.accent ? 'text-primary' : 'text-foreground',
              )}>
              {card.label}
            </Text>
          </View>
        ))}
      </View>
    </Frame>
  );
}

function SearchIllustration() {
  return (
    <Frame className="bg-tint-blue justify-center gap-4 p-6">
      <View className="h-14 flex-row items-center gap-3 rounded-2xl bg-card px-5 shadow-card">
        <AppIcon color={colors.foreground} name="search" size={20} />
        <Text className="font-sans-semibold text-[16px] text-foreground">fone de ouvido</Text>
      </View>
      <View className="flex-row items-center gap-4 rounded-2xl bg-card p-4 shadow-card">
        <Icon3D name="fone-de-ouvido" size={64} />
        <View className="min-w-0 flex-1 gap-1">
          <Text className="font-sans-bold text-[17px] text-foreground">Fone de ouvido</Text>
          <View className="flex-row items-center gap-1.5">
            <Icon3D name="localizacao" size={18} />
            <Text className="font-sans-semibold text-[14px] text-primary">
              Quarto · gaveta da mesa
            </Text>
          </View>
        </View>
      </View>
      <View className="flex-row items-center gap-4 rounded-2xl bg-card/60 p-4">
        <View className="opacity-60">
          <Icon3D name="livro" size={56} />
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-sans-bold text-[17px] text-muted-foreground">Livro: Sapiens</Text>
          <Text className="font-sans text-[14px] text-muted-foreground-3">Sala</Text>
        </View>
      </View>
    </Frame>
  );
}
