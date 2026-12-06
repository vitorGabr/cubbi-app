import { router } from 'expo-router';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import {
  isEnvironmentReference,
  referenceLocation,
} from '@/features/assistant/services/assistant-conversation';
import type { AssistantReference } from '@/features/assistant/types/assistant.types';
import { useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { environmentIconOf } from '@/features/nodes/services/environment';
import { DEFAULT_ITEM_ICON, itemIconOf } from '@/features/nodes/services/item-icon';
import { Button } from '@/shared/components/ui/button';
import { GlyphTile, type GlyphName } from '@/shared/components/ui/glyph';

type AssistantReferenceCardProps = {
  reference: AssistantReference;
};

export function AssistantReferenceCard({ reference }: AssistantReferenceCardProps) {
  const { t } = useTranslation(['assistant']);
  const environment = isEnvironmentReference(reference);
  const icon = useReferenceIcon(reference.id, environment);
  const location = referenceLocation(reference);

  function open(): void {
    router.push(environment ? `/environments/${reference.id}` : `/nodes/${reference.id}`);
  }

  return (
    <View className="w-[86%] gap-3 self-start rounded-2xl border border-border bg-card p-3">
      <View className="flex-row items-center gap-3">
        <View className="size-13 items-center justify-center rounded-lg bg-secondary">
          <GlyphTile name={icon} size={38} />
        </View>
        <View className="min-w-0 flex-1 gap-1.5">
          <Text className="font-sans-extrabold text-subhead text-foreground" numberOfLines={2}>
            {reference.title}
          </Text>
          {location.length > 0 ? (
            <View className="flex-row flex-wrap items-center gap-1">
              {location.map((title, index) => (
                <Fragment key={`${index}-${title}`}>
                  {index > 0 ? (
                    <Text className="font-sans text-xs text-muted-foreground-3">›</Text>
                  ) : null}
                  <View className="rounded-xs bg-accent px-2 py-0.75">
                    <Text
                      className="font-sans-bold text-xs text-accent-foreground"
                      numberOfLines={1}>
                      {title}
                    </Text>
                  </View>
                </Fragment>
              ))}
            </View>
          ) : null}
        </View>
      </View>
      <Button
        label={environment ? t('assistant:openEnvironment') : t('assistant:openItem')}
        size="sm"
        onPress={open}
      />
    </View>
  );
}

function useReferenceIcon(nodeId: string, environment: boolean): GlyphName {
  const node = useNodeQuery(nodeId).data;
  if (!node) {
    return DEFAULT_ITEM_ICON;
  }
  return environment ? environmentIconOf(node) : itemIconOf(node);
}
