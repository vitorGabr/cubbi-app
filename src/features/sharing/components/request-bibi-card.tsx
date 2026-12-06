import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { formatRequestAge } from '@/features/sharing/services/relative-time';
import { locationLabel } from '@/features/sharing/services/location-label';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { firstNameOf } from '@/features/sharing/services/share-participants';
import type { ShareNodeLocation } from '@/features/sharing/types/share-request.types';
import { AppIconTile } from '@/shared/components/ui/brand-mark';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';

const BIBI_AVATAR_SIZE = 24;
const ITEM_ICON_SIZE = 40;
const PIN_ICON_SIZE = 14;

type RequestBibiCardProps = {
  suggestion: ShareNodeLocation | null;
  shareNodeId: string;
};

export function RequestBibiCard({ suggestion, shareNodeId }: RequestBibiCardProps) {
  const { t } = useTranslation('requests');

  return (
    <Card className="gap-2.5 p-3.5" variant="accent">
      <View className="flex-row items-center gap-2">
        <AppIconTile size={BIBI_AVATAR_SIZE} />
        <Text className="font-sans-bold text-footnote text-accent-foreground">
          {t('request.bibi')}
        </Text>
      </View>
      {suggestion ? (
        <SuggestionBody shareNodeId={shareNodeId} suggestion={suggestion} />
      ) : (
        <Text className="font-sans text-subhead leading-5.5 text-accent-foreground">
          {t('request.noSuggestion')}
        </Text>
      )}
    </Card>
  );
}

function SuggestionBody({
  suggestion,
  shareNodeId,
}: {
  suggestion: ShareNodeLocation;
  shareNodeId: string;
}) {
  const { t } = useTranslation('requests');
  const time = formatRequestAge(suggestion.lastActivityAt);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        className="flex-row items-center gap-3 rounded-lg bg-card px-3 py-2.5 active:opacity-80"
        onPress={() => router.push(`/nodes/${suggestion.id}`)}>
        <GlyphTile name={itemIconOf(suggestion)} size={ITEM_ICON_SIZE} />
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-subhead text-foreground" numberOfLines={1}>
            {suggestion.title}
          </Text>
          <View className="mt-0.5 flex-row items-center gap-1">
            <GlyphTile name="localizacao" size={PIN_ICON_SIZE} />
            <Text
              className="min-w-0 flex-1 font-sans-semibold text-footnote text-accent-foreground"
              numberOfLines={1}>
              {locationLabel(suggestion.path, shareNodeId)}
            </Text>
          </View>
        </View>
      </Pressable>
      <Text className="font-sans text-xs text-foreground-muted">
        {suggestion.lastActor
          ? t('request.lastUpdate', { name: firstNameOf(suggestion.lastActor.name), time })
          : t('request.lastUpdateAnonymous', { time })}
      </Text>
    </>
  );
}
