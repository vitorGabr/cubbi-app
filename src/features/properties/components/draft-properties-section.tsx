import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { PropertyList } from '@/features/properties/components/property-list';
import { AddPropertyRow, PropertyRow } from '@/features/properties/components/property-row';
import { usePropertyDrafts } from '@/features/properties/hooks/use-property-drafts';
import { removePropertyDraft } from '@/features/properties/services/property-draft-session';
import { propertyLabel } from '@/features/properties/services/property-rules';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { IconButton } from '@/shared/components/ui/icon-button';

type DraftPropertiesSectionProps = {
  sessionId: string;
  itemTitle: string;
};

export function DraftPropertiesSection({ sessionId, itemTitle }: DraftPropertiesSectionProps) {
  const { t } = useTranslation('properties');
  const drafts = usePropertyDrafts(sessionId);
  const params = { sessionId, title: itemTitle };

  function add(): void {
    router.push({ pathname: '/properties', params });
  }

  if (drafts.length === 0) {
    return (
      <Pressable
        accessibilityRole="button"
        className="flex-row items-center gap-3 rounded-lg bg-secondary px-4 py-3.5 active:bg-surface-tertiary"
        onPress={add}>
        <AppIcon colorClassName="accent-primary" name="sparkles" size={20} />
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-subhead text-foreground">
            {t('section.addDetailsTitle')}
          </Text>
          <Text className="mt-0.5 font-sans text-footnote text-muted-foreground">
            {t('section.addDetailsHint')}
          </Text>
        </View>
        <AppIcon colorClassName="accent-muted-foreground-2" name="chevron-right" size={14} />
      </Pressable>
    );
  }

  return (
    <PropertyList
      footer={<AddPropertyRow label={t('section.addDetail')} onPress={add} />}
      properties={drafts}
      renderRow={(draft, index) => (
        <PropertyRow
          property={draft}
          trailing={
            <IconButton
              accessibilityLabel={t('section.removeDraft', { label: propertyLabel(draft) })}
              icon="close"
              size="sm"
              variant="ghost"
              onPress={() => removePropertyDraft(sessionId, index)}
            />
          }
          onPress={() =>
            router.push({ pathname: '/properties/edit', params: { ...params, index } })
          }
        />
      )}
    />
  );
}
