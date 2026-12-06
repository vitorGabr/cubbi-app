import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import {
  environmentArtOf,
  environmentIconOf,
  itemCountLabel,
} from '@/features/nodes/services/environment';
import { SearchLauncher } from '@/features/nodes/components/search-launcher';
import type { Node } from '@/features/nodes/types/node.types';
import type { NodeMenu } from '@/shared/components/ui/action-sheet';
import { EnvironmentArt } from '@/shared/components/ui/art';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { IconButton } from '@/shared/components/ui/icon-button';
import { NativeHeader } from '@/shared/components/ui/native-header';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { cn } from '@/shared/lib/cn';
import { hasNativeHeader } from '@/shared/lib/native-header';

const ART_WIDTH = 124;
const ART_HEIGHT = 70;

type EnvironmentHeaderProps = {
  environment: Node;
  menu: NodeMenu;
  onSearch: () => void;
};

export function EnvironmentHeader({ environment, menu, onSearch }: EnvironmentHeaderProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const art = environmentArtOf(environment);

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

      <View className="flex-row items-center gap-4">
        <View className="h-22 w-34 items-center justify-center overflow-hidden rounded-2xl border border-border bg-card">
          {art ? (
            <EnvironmentArt height={ART_HEIGHT} name={art} width={ART_WIDTH} />
          ) : (
            <GlyphTile name={environmentIconOf(environment)} round size={56} />
          )}
        </View>
        <View className="min-w-0 flex-1 gap-1">
          <Text
            accessibilityRole="header"
            className="font-sans-semibold text-4xl leading-8.5 tracking-tight text-foreground"
            numberOfLines={2}>
            {environment.title}
          </Text>
          <Text className="font-sans text-subhead text-muted-foreground">
            {itemCountLabel(environment.childrenCount)}
          </Text>
        </View>
      </View>

      {environment.childrenCount > 0 ? (
        <SearchLauncher
          label={t('nodes:environments.header.searchIn', { title: environment.title })}
          placeholder={t('nodes:environments.header.searchHere')}
          onPress={onSearch}
        />
      ) : null}

      <SectionTitle title={t('nodes:environments.header.items')} variant="overline" />
    </View>
  );
}
