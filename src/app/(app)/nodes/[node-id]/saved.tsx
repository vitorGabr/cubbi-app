import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { useNodeImagesQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { AppImage } from '@/shared/components/ui/app-image';
import { BibiMascot } from '@/shared/components/ui/art';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { GlyphTile } from '@/shared/components/ui/glyph';
import { Screen } from '@/shared/components/ui/screen';

function goHome(): void {
  router.dismissTo('/');
}

export default function NodeSavedScreen() {
  const { t } = useTranslation(['nodes', 'common']);
  const { 'node-id': nodeId } = useLocalSearchParams<{ 'node-id': string }>();
  const nodeQuery = useNodeQuery(nodeId);
  const imagesQuery = useNodeImagesQuery(nodeId);
  const environmentQuery = useNodeQuery(nodeQuery.data?.parentId ?? undefined);
  const node = nodeQuery.data;
  const environment = environmentQuery.data;
  const photo = imagesQuery.data?.[0];

  function addAnother(): void {
    router.replace({ pathname: '/nodes/create', params: { parentId: node?.parentId ?? '' } });
  }

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <View className="flex-1 items-center justify-center gap-6 px-3">
        <BibiMascot pose="comemorando" size={176} />
        <View className="items-center gap-2">
          <Text className="text-center font-sans-semibold text-4xl tracking-tight text-foreground">
            {t('nodes:items.saved.title')}
          </Text>
          <Text className="text-center font-sans text-base leading-6 text-muted-foreground">
            {t('nodes:items.saved.subtitle')}
          </Text>
        </View>

        {node ? (
          <Card className="w-full flex-row items-center gap-3.5 px-4 py-3.5" variant="outlined">
            {photo ? (
              <AppImage
                cachePolicy="disk"
                className="h-13 w-13 rounded-md"
                contentFit="cover"
                source={{ uri: photo.url, cacheKey: `image-${photo.id}` }}
              />
            ) : (
              <GlyphTile name={itemIconOf(node)} size={52} />
            )}
            <View className="min-w-0 flex-1">
              <Text className="font-sans-semibold text-base text-foreground" numberOfLines={1}>
                {node.title}
              </Text>
              {environment ? (
                <View className="mt-1 flex-row items-center gap-1.5">
                  <AppIcon colorClassName="accent-primary" name="location" size={14} />
                  <Text className="font-sans-medium text-sm text-primary" numberOfLines={1}>
                    {environment.title}
                  </Text>
                </View>
              ) : null}
            </View>
          </Card>
        ) : null}
      </View>

      <View className="gap-2.5 pb-2">
        <Button label={t('nodes:items.saved.addAnother')} onPress={addAnother} />
        <Button label={t('nodes:items.saved.goHome')} variant="secondary" onPress={goHome} />
      </View>
    </Screen>
  );
}
