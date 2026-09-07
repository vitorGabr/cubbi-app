import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';

import { useNodeImagesQuery, useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { environmentIconOf } from '@/features/nodes/services/environment';
import { AppImage } from '@/shared/components/ui/app-image';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { Screen } from '@/shared/components/ui/screen';

function goHome(): void {
  router.dismissTo('/');
}

/** Confirmação depois de salvar um item: mostra o que foi salvo e em qual ambiente. */
export default function NodeSavedScreen() {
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
      <StatusBar style="dark" />
      <View className="flex-1 items-center justify-center gap-6 px-3">
        <Icon3D name="confirmacao" size={120} />
        <View className="items-center gap-2">
          <Text className="text-center font-sans-extrabold text-[26px] tracking-[-0.6px] text-foreground">
            Item salvo!
          </Text>
          <Text className="text-center font-sans text-[16px] leading-6 text-muted-foreground">
            Agora você sabe onde tá.
          </Text>
        </View>

        {node ? (
          <Card className="w-full flex-row items-center gap-3.5 px-4 py-3.5" variant="accent">
            {photo ? (
              <AppImage
                cachePolicy="disk"
                className="h-[52px] w-[52px] rounded-md"
                contentFit="cover"
                source={{ uri: photo.url, cacheKey: `image-${photo.id}` }}
              />
            ) : (
              <Icon3D name={itemIconOf(node)} size={52} />
            )}
            <View className="min-w-0 flex-1">
              <Text className="font-sans-bold text-[16px] text-foreground" numberOfLines={1}>
                {node.title}
              </Text>
              {environment ? (
                <View className="mt-1 flex-row items-center gap-1.5">
                  <Icon3D name={environmentIconOf(environment)} size={20} />
                  <Text className="font-sans-semibold text-[14px] text-primary" numberOfLines={1}>
                    {environment.title}
                  </Text>
                </View>
              ) : null}
            </View>
          </Card>
        ) : null}
      </View>

      <View className="gap-2.5 pb-2">
        <Button label="Adicionar outro" onPress={addAnother} />
        <Button label="Voltar ao início" variant="secondary" onPress={goHome} />
      </View>
    </Screen>
  );
}
