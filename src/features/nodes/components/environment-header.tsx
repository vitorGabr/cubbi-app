import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import {
  environmentIconOf,
  environmentTintOf,
  itemCountLabel,
} from '@/features/nodes/services/environment';
import type { Node } from '@/features/nodes/types/node.types';
import type { NodeMenu } from '@/shared/components/ui/action-sheet';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { IconButton } from '@/shared/components/ui/icon-button';
import { NativeHeader } from '@/shared/components/ui/native-header';
import { NavIcon } from '@/shared/components/ui/nav-icon';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { tintBackgroundClass } from '@/shared/design/tints';
import { cn } from '@/shared/lib/cn';
import { hasNativeHeader } from '@/shared/lib/native-header';

const SEARCH_ICON_SIZE = 32;

type EnvironmentHeaderProps = {
  environment: Node;
  menu: NodeMenu;
  onSearch: () => void;
};

export function EnvironmentHeader({ environment, menu, onSearch }: EnvironmentHeaderProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <View className={cn('gap-5 pb-3', hasNativeHeader && 'pt-2')}>
      <NativeHeader
        menu={{ ...menu, label: t('nodes:environments.header.moreOptions'), icon: 'more-vertical' }}
      />
      {hasNativeHeader ? null : (
        <View className="flex-row items-center justify-between py-3">
          <IconButton
            accessibilityLabel={t('common:back')}
            icon="back"
            onPress={() => router.back()}
          />
          <IconButton
            accessibilityLabel={t('nodes:environments.header.moreOptions')}
            icon="more-vertical"
            onPress={menu.open}
          />
        </View>
      )}

      <View
        className={cn(
          'flex-row items-center gap-4 rounded-2xl px-5 py-5',
          tintBackgroundClass[environmentTintOf(environment)],
        )}>
        <GlyphTile name={environmentIconOf(environment)} size={88} />
        <View className="min-w-0 flex-1">
          <Text
            className="font-sans-extrabold text-3xl leading-8 tracking-tight text-foreground"
            numberOfLines={2}>
            {environment.title}
          </Text>
          <Text className="mt-1 font-sans text-subhead text-muted-foreground">
            {itemCountLabel(environment.childrenCount)}
          </Text>
        </View>
      </View>

      {environment.childrenCount > 0 ? (
        <Pressable
          accessibilityLabel={t('nodes:environments.header.searchIn', { title: environment.title })}
          accessibilityRole="search"
          className="h-12 flex-row items-center gap-3 rounded-md bg-input px-4 active:bg-surface-tertiary"
          onPress={onSearch}>
          <NavIcon
            name="search"
            size={SEARCH_ICON_SIZE}
            tintColorClassName="accent-muted-foreground-2"
          />
          <Text className="font-sans-medium text-subhead text-muted-foreground-2">
            {t('nodes:environments.header.searchHere')}
          </Text>
        </Pressable>
      ) : null}

      <SectionTitle title={t('nodes:environments.header.items')} variant="overline" />
    </View>
  );
}
