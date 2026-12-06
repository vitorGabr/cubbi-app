import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import {
  environmentIconOf,
  environmentTintOf,
  itemCountLabel,
} from '@/features/nodes/services/environment';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { tintBackgroundClass } from '@/shared/design/tints';
import { cn } from '@/shared/lib/cn';

type EnvironmentChoiceCardProps = {
  node: NodeListItem;
  selected: boolean;
  onPress: () => void;
  className?: string;
};

/** Card selecionável de ambiente usado na etapa "Onde está?" do cadastro. */
export function EnvironmentChoiceCard({
  node,
  selected,
  onPress,
  className,
}: EnvironmentChoiceCardProps) {
  return (
    <Pressable
      accessibilityLabel={node.title}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      className={cn(
        'gap-1.5 rounded-xl border-2 px-3.5 py-2.5 active:opacity-80',
        selected ? 'border-primary bg-accent' : 'border-transparent',
        !selected && tintBackgroundClass[environmentTintOf(node)],
        className,
      )}
      onPress={onPress}>
      <GlyphTile name={environmentIconOf(node)} size={52} />
      <View>
        <Text className="font-sans-bold text-subhead text-foreground" numberOfLines={1}>
          {node.title}
        </Text>
        <Text className="mt-0.5 font-sans text-footnote text-muted-foreground">
          {itemCountLabel(node.childrenCount)}
        </Text>
      </View>
      {selected ? (
        <View className="absolute right-3 top-3 h-[22px] w-[22px] items-center justify-center rounded-full bg-primary">
          <AppIcon
            colorClassName="accent-primary-foreground"
            name="check"
            size={12}
            strokeWidth={3}
          />
        </View>
      ) : null}
    </Pressable>
  );
}

type CreateEnvironmentCardProps = {
  onPress: () => void;
  className?: string;
};

export function CreateEnvironmentCard({ onPress, className }: CreateEnvironmentCardProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <Pressable
      accessibilityRole="button"
      className={cn(
        'gap-1.5 rounded-xl border-2 border-dashed border-border-strong px-3.5 py-2.5 active:bg-secondary',
        className,
      )}
      onPress={onPress}>
      <GlyphTile name="caixa-aberta" size={52} />
      <View>
        <Text className="font-sans-bold text-subhead text-primary" numberOfLines={1}>
          {t('nodes:environments.newCard')}
        </Text>
        <Text className="mt-0.5 font-sans text-footnote text-muted-foreground">
          {t('nodes:environments.createNow')}
        </Text>
      </View>
    </Pressable>
  );
}
