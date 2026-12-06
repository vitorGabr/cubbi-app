import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { itemIconOf } from '@/features/nodes/services/item-icon';
import { locationLabel } from '@/features/sharing/services/location-label';
import type { ShareNodeLocation } from '@/features/sharing/types/share-request.types';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';

const STATUS_ICON_SIZE = 32;
const ITEM_ICON_SIZE = 40;

type RequestFoundCardProps = {
  found: ShareNodeLocation | null;
  shareNodeId: string;
};

export function RequestFoundCard({ found, shareNodeId }: RequestFoundCardProps) {
  const { t } = useTranslation('requests');

  return (
    <Card className="gap-2.5 p-3.5" variant="accent">
      <View className="flex-row items-center gap-2">
        <GlyphTile name="confirmacao" size={STATUS_ICON_SIZE} />
        <Text className="font-sans-extrabold text-body text-accent-foreground">
          {t('request.foundTitle')}
        </Text>
      </View>
      {found ? (
        <Pressable
          accessibilityRole="button"
          className="flex-row items-center gap-3 rounded-lg bg-card px-3 py-2.5 active:opacity-80"
          onPress={() => router.push(`/nodes/${found.id}`)}>
          <GlyphTile name={itemIconOf(found)} size={ITEM_ICON_SIZE} />
          <View className="min-w-0 flex-1">
            <Text className="font-sans-bold text-subhead text-foreground" numberOfLines={1}>
              {found.title}
            </Text>
            <Text
              className="mt-0.5 font-sans-semibold text-footnote text-accent-foreground"
              numberOfLines={1}>
              {locationLabel(found.path, shareNodeId)}
            </Text>
          </View>
        </Pressable>
      ) : (
        <Text className="font-sans text-subhead leading-5.5 text-accent-foreground">
          {t('request.foundWithoutPlace')}
        </Text>
      )}
    </Card>
  );
}
