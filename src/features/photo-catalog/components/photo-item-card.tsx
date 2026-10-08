import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import {
  draftDetails,
  MAX_ITEM_QUANTITY,
  type PhotoItemDraftChanges,
} from '@/features/photo-catalog/services/photo-review';
import type { PhotoItemDraft } from '@/features/photo-catalog/types/photo-catalog.types';
import { Badge } from '@/shared/components/ui/badge';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import type { EnvironmentTint } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import { Radio } from '@/shared/components/ui/radio';
import { Stepper } from '@/shared/components/ui/stepper';
import { tintBackgroundClass } from '@/shared/design/tints';
import { cn } from '@/shared/lib/cn';
import { haptics } from '@/shared/lib/haptics';

const AnimatedView = withUniwind(Animated.View);

const ITEM_TINTS: readonly EnvironmentTint[] = [
  'mint',
  'sky',
  'peach',
  'yellow',
  'teal',
  'sand',
  'orange',
  'rose',
  'blue',
  'slate',
];

const ENTERING_STEP_MS = 45;
const ENTERING_MAX_DELAY_MS = 360;
const titleInputStyle = { includeFontPadding: false, textAlignVertical: 'center' } as const;

type PhotoItemCardProps = {
  draft: PhotoItemDraft;
  index: number;
  onChange: (changes: PhotoItemDraftChanges) => void;
};

export function PhotoItemCard({ draft, index, onChange }: PhotoItemCardProps) {
  const { t } = useTranslation('catalog');
  const [editing, setEditing] = useState(false);
  const details = draftDetails(draft);
  const title = draft.title.trim() || t('untitled');
  const tint = ITEM_TINTS[index % ITEM_TINTS.length] ?? 'mint';

  return (
    <AnimatedView
      entering={FadeInDown.delay(Math.min(index * ENTERING_STEP_MS, ENTERING_MAX_DELAY_MS))}
      layout={LinearTransition}>
      <Card
        className={cn('gap-3 p-3', !draft.selected && 'opacity-50')}
        variant={draft.selected ? 'elevated' : 'outlined'}>
        <View className="flex-row items-center gap-3">
          <View
            className={cn(
              'h-15 w-15 items-center justify-center rounded-lg',
              tintBackgroundClass[tint],
            )}>
            <Icon3D name={draft.icon} size={42} />
          </View>

          <View className="min-w-0 flex-1 gap-1.5">
            <TextInput
              accessibilityLabel={t('titlePlaceholder')}
              autoCapitalize="sentences"
              className={cn(
                '-mx-2 rounded-sm px-2 py-1 font-sans-bold text-body leading-5.5 text-foreground',
                editing && 'bg-input',
              )}
              maxLength={200}
              placeholder={t('titlePlaceholder')}
              placeholderTextColorClassName="accent-muted-foreground-2"
              returnKeyType="done"
              style={titleInputStyle}
              value={draft.title}
              onBlur={() => setEditing(false)}
              onChangeText={(text) => onChange({ title: text })}
              onFocus={() => setEditing(true)}
            />
            {details.length > 0 ? (
              <View className="flex-row flex-wrap gap-1.5">
                {details.map((detail, detailIndex) => (
                  <Badge
                    key={detail}
                    label={detail}
                    variant={detailIndex === 0 && draft.brand ? 'accent' : 'neutral'}
                  />
                ))}
              </View>
            ) : null}
          </View>

          <Pressable
            accessibilityLabel={t('include', { title })}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: draft.selected }}
            className="self-start"
            hitSlop={12}
            onPress={() => {
              haptics.selection();
              onChange({ selected: !draft.selected });
            }}>
            <Radio selected={draft.selected} />
          </Pressable>
        </View>

        <View className="flex-row items-center justify-between border-t border-border-soft pt-2.5">
          <Text className="font-sans-semibold text-footnote text-muted-foreground">
            {t('quantity')}
          </Text>
          <Stepper
            label={t('quantity')}
            max={MAX_ITEM_QUANTITY}
            min={1}
            value={draft.quantity}
            onChange={(quantity) => onChange({ quantity })}
          />
        </View>
      </Card>
    </AnimatedView>
  );
}
