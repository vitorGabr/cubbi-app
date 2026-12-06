import { router } from 'expo-router';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { NodePathItem } from '@/features/nodes/types/node.types';
import { cn } from '@/shared/lib/cn';

type ItemLocationTrailProps = {
  location: readonly NodePathItem[];
};

export function ItemLocationTrail({ location }: ItemLocationTrailProps) {
  const { t } = useTranslation(['nodes']);

  return (
    <View className="gap-2">
      <Text className="font-sans text-footnote text-muted-foreground">
        {t('nodes:itemDetails.inLabel')}
      </Text>
      {location.length === 0 ? (
        <View className="self-start rounded-md bg-secondary px-3 py-1.75">
          <Text className="font-sans text-sm text-muted-foreground">
            {t('nodes:itemDetails.noEnvironment')}
          </Text>
        </View>
      ) : (
        <View className="flex-row flex-wrap items-center gap-1.5">
          {location.map((place, index) => (
            <Fragment key={place.id}>
              {index > 0 ? (
                <Text className="font-sans text-sm text-muted-foreground">›</Text>
              ) : null}
              <Pressable
                accessibilityLabel={t('nodes:itemDetails.openPlace', { title: place.title })}
                accessibilityRole="link"
                className={cn(
                  'rounded-md px-3 py-1.75 active:opacity-70',
                  index === 0 ? 'bg-warning-soft' : 'bg-secondary',
                )}
                onPress={() => openPlace(place.id, index)}>
                <Text
                  className={cn(
                    'text-sm',
                    index === 0
                      ? 'font-sans-semibold text-warning-foreground'
                      : 'font-sans text-foreground',
                  )}
                  numberOfLines={1}>
                  {place.title}
                </Text>
              </Pressable>
            </Fragment>
          ))}
        </View>
      )}
    </View>
  );
}

function openPlace(id: string, depth: number): void {
  router.push(depth === 0 ? `/environments/${id}` : `/nodes/${id}`);
}
