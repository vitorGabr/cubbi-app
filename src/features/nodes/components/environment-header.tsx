import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import {
  environmentIconOf,
  environmentTintOf,
  itemCountLabel,
} from '@/features/nodes/services/environment';
import type { Node } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { IconButton } from '@/shared/components/ui/icon-button';
import { NativeHeader } from '@/shared/components/ui/native-header';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { tintBackgroundClass } from '@/shared/design/tints';
import { cn } from '@/shared/lib/cn';
import { hasNativeHeader } from '@/shared/lib/native-header';

type EnvironmentHeaderProps = {
  environment: Node;
  onMore: () => void;
  onSearch: () => void;
};

export function EnvironmentHeader({ environment, onMore, onSearch }: EnvironmentHeaderProps) {
  return (
    <View className={cn('gap-5 pb-3', hasNativeHeader && 'pt-2')}>
      <NativeHeader actions={[{ label: 'Mais opções', icon: 'more-vertical', onPress: onMore }]} />
      {hasNativeHeader ? null : (
        <View className="flex-row items-center justify-between py-3">
          <IconButton accessibilityLabel="Voltar" icon="back" onPress={() => router.back()} />
          <IconButton accessibilityLabel="Mais opções" icon="more-vertical" onPress={onMore} />
        </View>
      )}

      <View
        className={cn(
          'flex-row items-center gap-4 rounded-2xl px-5 py-5',
          tintBackgroundClass[environmentTintOf(environment)],
        )}>
        <Icon3D name={environmentIconOf(environment)} size={88} />
        <View className="min-w-0 flex-1">
          <Text
            className="font-sans-extrabold text-[26px] leading-8 tracking-[-0.6px] text-foreground"
            numberOfLines={2}>
            {environment.title}
          </Text>
          <Text className="mt-1 font-sans text-[15px] text-muted-foreground">
            {itemCountLabel(environment.childrenCount)}
          </Text>
        </View>
      </View>

      {environment.childrenCount > 0 ? (
        <Pressable
          accessibilityLabel={`Buscar em ${environment.title}`}
          accessibilityRole="search"
          className="h-12 flex-row items-center gap-3 rounded-md bg-input px-4 active:bg-surface-tertiary"
          onPress={onSearch}>
          <AppIcon colorClassName="accent-muted-foreground-2" name="search" size={20} />
          <Text className="font-sans-medium text-[15px] text-muted-foreground-2">
            Buscar neste ambiente
          </Text>
        </Pressable>
      ) : null}

      <SectionTitle title="Itens" variant="overline" />
    </View>
  );
}
