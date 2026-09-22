import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { BigNumberInput } from '@/features/properties/components/editors/big-number-input';
import type { ValueEditorProps } from '@/features/properties/components/editors/editor.types';
import { DIMENSION_UNITS } from '@/features/properties/services/property-catalog';
import { formatPropertyValue } from '@/features/properties/services/property-rules';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { SegmentedControl } from '@/shared/components/ui/segmented-control';

const SIDES = ['width', 'height', 'depth'] as const;

const UNIT_OPTIONS = DIMENSION_UNITS.map((unit) => ({ value: unit, label: unit }));

export function DimensionsEditor({ value, onChange }: ValueEditorProps<'dimensions'>) {
  const { t } = useTranslation('properties');

  return (
    <View className="gap-4">
      <Text className="text-center font-sans-extrabold text-2xl tracking-tight text-foreground">
        {formatPropertyValue('dimensions', value)}
      </Text>

      <View className="flex-row items-center gap-1 rounded-lg bg-secondary p-1">
        {SIDES.map((side, index) => {
          const label = t(`editors.dimensions.${side}`);

          return (
            <Fragment key={side}>
              {index > 0 ? (
                <Text className="font-sans text-lg text-muted-foreground-2">×</Text>
              ) : null}
              <View className="flex-1 items-center gap-1 rounded-md bg-card py-3">
                <BigNumberInput
                  accessibilityLabel={label}
                  autoFocus={index === 0}
                  fontSize={26}
                  value={value[side]}
                  onChange={(amount) =>
                    onChange({ ...value, [side]: amount === 0 ? null : amount })
                  }
                />
                <Text className="font-sans-semibold text-xs text-muted-foreground">{label}</Text>
              </View>
            </Fragment>
          );
        })}
      </View>

      <View className="gap-2.5">
        <SectionTitle title={t('editors.unit')} variant="overline" />
        <SegmentedControl
          options={UNIT_OPTIONS}
          value={value.unit}
          onChange={(unit) => onChange({ ...value, unit })}
        />
      </View>
    </View>
  );
}
