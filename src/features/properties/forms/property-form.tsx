import { useTranslation } from 'react-i18next';
import { ScrollView, Text, TextInput, View } from 'react-native';
import * as v from 'valibot';
import { useCSSVariable } from 'uniwind';

import type { DateShortcutOrigin } from '@/features/properties/components/editors/date-editor';
import { PropertyValueEditor } from '@/features/properties/components/property-value-editor';
import {
  propertyFormSchema,
  type PropertyFormValues,
} from '@/features/properties/schemas/property.schema';
import {
  CUSTOM_VALUE_TYPES,
  customValueTypeLabel,
  emptyValue,
  propertyKindLabel,
  propertyKindSpec,
} from '@/features/properties/services/property-catalog';
import { toIsoDate } from '@/features/properties/services/property-rules';
import type { PropertyDraft } from '@/features/properties/types/property.types';
import { FormError, useAppForm } from '@/shared/components/form';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Chip } from '@/shared/components/ui/chip';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { firstFormError } from '@/shared/lib/form-errors';

type PropertyFormProps = {
  initial: PropertyDraft;
  typeLocked: boolean;
  warrantyOrigin: DateShortcutOrigin;
  submitLabel: string;
  pending: boolean;
  errorMessage?: string;
  onSubmit: (draft: PropertyDraft) => void;
};

export function PropertyForm({
  initial,
  typeLocked,
  warrantyOrigin,
  submitLabel,
  pending,
  errorMessage,
  onSubmit,
}: PropertyFormProps) {
  const { t } = useTranslation('properties');
  const [mutedForeground3Color, foregroundColor] = useCSSVariable([
    '--color-muted-foreground-3',
    '--color-foreground',
  ]) as string[];
  const custom = initial.kind === 'custom';
  const spec = propertyKindSpec(initial.kind);

  const form = useAppForm({
    defaultValues: {
      kind: initial.kind,
      label: initial.label ?? '',
      value: initial.value,
    } satisfies PropertyFormValues as PropertyFormValues,
    validators: { onSubmit: propertyFormSchema },
    onSubmit: ({ value }) => {
      const data = v.parse(propertyFormSchema, value);

      onSubmit({ kind: data.kind, label: custom ? data.label : undefined, value: data.value });
    },
  });

  return (
    <View className="gap-4.5">
      {custom ? (
        <form.Field name="label">
          {(field) => (
            <View className="gap-1.5">
              <View className="gap-1 rounded-lg bg-secondary px-4 py-3">
                <Text className="font-sans-semibold text-xs text-muted-foreground">
                  {t('form.nameLabel')}
                </Text>
                <TextInput
                  accessibilityLabel={t('form.nameAccessibilityLabel')}
                  autoCapitalize="sentences"
                  autoFocus={!initial.label}
                  maxLength={40}
                  placeholder={t('form.namePlaceholder')}
                  placeholderTextColor={mutedForeground3Color}
                  style={{ color: foregroundColor, fontSize: 17, padding: 0 }}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChangeText={field.handleChange}
                />
              </View>
              <FieldError errors={field.state.meta.errors} />
            </View>
          )}
        </form.Field>
      ) : (
        <View className="flex-row items-center gap-2.5">
          <View className="h-9 w-9 items-center justify-center rounded-sm bg-accent">
            <AppIcon colorClassName="accent-primary" name={spec.icon} size={20} />
          </View>
          <Text className="font-sans-bold text-subhead text-foreground">
            {propertyKindLabel(initial.kind)}
          </Text>
        </View>
      )}

      <form.Field name="value">
        {(field) => (
          <View className="gap-4.5">
            {custom && !typeLocked ? (
              <View className="gap-2.5">
                <SectionTitle title={t('form.typeTitle')} variant="overline" />
                <ScrollView
                  horizontal
                  contentContainerClassName="gap-2"
                  keyboardShouldPersistTaps="handled"
                  showsHorizontalScrollIndicator={false}>
                  {CUSTOM_VALUE_TYPES.map((option) => {
                    const selected = option.type === field.state.value.type;

                    return (
                      <Chip
                        key={option.type}
                        label={customValueTypeLabel(option.type)}
                        selected={selected}
                        start={
                          <AppIcon
                            colorClassName={
                              selected ? 'accent-primary-foreground' : 'accent-foreground'
                            }
                            name={option.icon}
                            size={15}
                          />
                        }
                        onPress={() =>
                          field.handleChange(emptyValue(option.type, toIsoDate(new Date())))
                        }
                      />
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}
            <PropertyValueEditor
              kind={initial.kind}
              placeholder={custom ? t('form.valuePlaceholder') : propertyKindLabel(initial.kind)}
              value={field.state.value}
              warrantyOrigin={warrantyOrigin}
              onChange={field.handleChange}
            />
          </View>
        )}
      </form.Field>

      <form.Subscribe
        selector={(state) =>
          Object.entries(state.fieldMeta)
            .filter(([name]) => name.startsWith('value'))
            .flatMap(([, meta]) => meta?.errors ?? [])
        }>
        {(errors) => <FieldError errors={errors} />}
      </form.Subscribe>

      <FormError message={errorMessage} />

      <form.AppForm>
        <form.SubmitButton label={submitLabel} pending={pending} />
      </form.AppForm>
    </View>
  );
}

function FieldError({ errors }: { errors: unknown[] }) {
  const message = firstFormError(errors);

  return message ? (
    <Text
      accessibilityRole="alert"
      className="text-center font-sans-medium text-sm text-destructive">
      {message}
    </Text>
  ) : null;
}
