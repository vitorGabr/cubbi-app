import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useCreateNodeMutation } from '@/features/nodes/hooks/use-create-node-mutation';
import {
  STARTER_ENVIRONMENTS,
  type StarterEnvironment,
} from '@/features/nodes/services/starter-environments';
import { openPhotoCatalog } from '@/features/photo-catalog/services/open-photo-catalog';
import { FormError } from '@/shared/components/form';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { environmentTintFor } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { Spinner } from '@/shared/components/ui/spinner';
import { tintBackgroundClass } from '@/shared/design/tints';
import { cn } from '@/shared/lib/cn';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function HomeFirstItem() {
  const { t } = useTranslation(['nodes', 'catalog', 'common']);
  const createMutation = useCreateNodeMutation();
  const [pendingId, setPendingId] = useState<StarterEnvironment['id'] | null>(null);
  const busy = createMutation.isPending;
  const error = createMutation.error ? getApiErrorMessage(createMutation.error) : undefined;

  function createStarter(preset: StarterEnvironment): void {
    if (busy) return;

    setPendingId(preset.id);
    createMutation.mutate(
      {
        title: t(preset.nameKey),
        parentId: null,
        metadata: { icon: preset.icon },
      },
      {
        onSuccess: (node) => {
          openPhotoCatalog({ id: node.id, title: node.title, parentId: node.parentId });
        },
        onSettled: () => setPendingId(null),
      },
    );
  }

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="grow gap-5 pb-8 pt-2"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View className="items-center gap-2 px-2">
        <Text className="text-center font-sans-extrabold text-3xl leading-7.5 tracking-tight text-foreground">
          {t('nodes:home.emptyTitle')}
        </Text>
        <Text className="text-center font-sans text-base leading-6 text-muted-foreground">
          {t('nodes:home.emptyDescription')}
        </Text>
      </View>

      <Card className="flex-row items-center gap-3 px-4 py-4" variant="accent">
        <Icon3D name="camera" size={72} />
        <View className="min-w-0 flex-1 gap-1">
          <Text className="font-sans-extrabold text-lg text-foreground">{t('catalog:entry')}</Text>
          <Text className="font-sans text-sm leading-5 text-muted-foreground">
            {t('nodes:home.photoFirstBody')}
          </Text>
        </View>
      </Card>

      <View className="gap-3">
        <SectionTitle title={t('nodes:home.starterTitle')} />
        {chunkPairs(STARTER_ENVIRONMENTS).map((pair) => (
          <View className="flex-row gap-3" key={pair[0].id}>
            {pair.map((preset) => {
              const title = t(preset.nameKey);
              const pending = pendingId === preset.id;
              return (
                <Pressable
                  accessibilityLabel={t('nodes:home.starterAction', { title })}
                  accessibilityRole="button"
                  accessibilityState={{ busy: pending, disabled: busy }}
                  className={cn(
                    'flex-1 gap-2 rounded-xl px-3.5 py-3 active:opacity-80',
                    tintBackgroundClass[environmentTintFor(preset.icon)],
                    busy && !pending && 'opacity-40',
                  )}
                  disabled={busy}
                  key={preset.id}
                  onPress={() => createStarter(preset)}>
                  <View className="flex-row items-start justify-between">
                    <Icon3D name={preset.icon} size={48} />
                    {pending ? <Spinner size="sm" /> : null}
                  </View>
                  <Text
                    className="font-sans-bold text-base leading-5 text-foreground"
                    numberOfLines={2}>
                    {title}
                  </Text>
                </Pressable>
              );
            })}
            {pair.length === 1 ? <View className="flex-1" /> : null}
          </View>
        ))}
      </View>

      <Button
        label={t('nodes:home.emptyAction')}
        size="md"
        variant="outline"
        onPress={openCustomEnvironment}
      />
      <FormError message={error} />
    </ScrollView>
  );
}

function openCustomEnvironment(): void {
  router.push('/environments/new');
}

function chunkPairs<T>(list: readonly T[]): T[][] {
  const pairs: T[][] = [];
  for (let index = 0; index < list.length; index += 2) {
    pairs.push(list.slice(index, index + 2));
  }
  return pairs;
}
