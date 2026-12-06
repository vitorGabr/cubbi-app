import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import {
  isEnvironmentReference,
  referenceLocation,
} from '@/features/assistant/services/assistant-conversation';
import type { AssistantReference } from '@/features/assistant/types/assistant.types';
import { useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import { environmentIconOf } from '@/features/nodes/services/environment';
import { DEFAULT_ITEM_ICON, itemIconOf } from '@/features/nodes/services/item-icon';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { GlyphTile, type GlyphName } from '@/shared/components/ui/glyph';

const LOCATION_SEPARATOR = ' › ';

type AssistantReferenceCardProps = {
  reference: AssistantReference;
};

export function AssistantReferenceCard({ reference }: AssistantReferenceCardProps) {
  const { t } = useTranslation(['assistant']);
  const environment = isEnvironmentReference(reference);
  const icon = useReferenceIcon(reference.id, environment);
  const location = referenceLocation(reference).join(LOCATION_SEPARATOR);

  function open(): void {
    router.push(environment ? `/environments/${reference.id}` : `/nodes/${reference.id}`);
  }

  return (
    <Pressable
      accessibilityHint={environment ? t('assistant:openEnvironment') : t('assistant:openItem')}
      accessibilityLabel={location ? `${reference.title}, ${location}` : reference.title}
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 rounded-2xl border border-border bg-card p-3 active:bg-secondary"
      onPress={open}>
      <GlyphTile name={icon} size={64} />
      <View className="min-w-0 flex-1 gap-1.5">
        <Text className="font-sans-semibold text-subhead text-foreground" numberOfLines={2}>
          {reference.title}
        </Text>
        {location ? (
          <View className="flex-row items-center gap-1.5">
            <AppIcon colorClassName="accent-primary" name="location" size={14} strokeWidth={2} />
            <Text
              className="min-w-0 flex-1 font-sans text-footnote text-muted-foreground"
              numberOfLines={1}>
              {location}
            </Text>
          </View>
        ) : null}
      </View>
      <AppIcon colorClassName="accent-muted-foreground" name="chevron-right" size={18} />
    </Pressable>
  );
}

function useReferenceIcon(nodeId: string, environment: boolean): GlyphName {
  const node = useNodeQuery(nodeId).data;
  if (!node) {
    return DEFAULT_ITEM_ICON;
  }
  return environment ? environmentIconOf(node) : itemIconOf(node);
}
