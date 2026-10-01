import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { PropertyForm } from '@/features/properties/forms/property-form';
import {
  type PropertyTargetParams,
  usePropertyTarget,
} from '@/features/properties/hooks/use-property-target';
import { emptyValueForKind } from '@/features/properties/services/property-catalog';
import {
  formatPropertyValue,
  propertyLabel,
  toIsoDate,
} from '@/features/properties/services/property-rules';
import type { PropertyKind } from '@/features/properties/types/property.types';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { useMountTime } from '@/shared/hooks/use-mount-time';

type EditPropertyParams = PropertyTargetParams & { kind?: PropertyKind };

export default function EditPropertyScreen() {
  const { t } = useTranslation(['properties', 'common']);
  const params = useLocalSearchParams<EditPropertyParams>();
  const navigation = useNavigation();
  const target = usePropertyTarget(params);
  const today = toIsoDate(useMountTime());
  const { editing } = target;
  const initial =
    editing ??
    (params.kind ? { kind: params.kind, value: emptyValueForKind(params.kind, today) } : undefined);
  const purchase = target.properties.find((property) => property.kind === 'purchase-date')?.value;
  const newCustom = !editing && initial?.kind === 'custom';

  function close(): void {
    navigation.getParent()?.goBack();
  }

  function confirmRemove(): void {
    if (!editing || !target.remove) return;
    const { remove } = target;

    Alert.alert(
      t('properties:screens.removeConfirmTitle', { label: propertyLabel(editing) }),
      t('properties:screens.removeConfirmBody', {
        value: formatPropertyValue(editing.kind, editing.value),
        itemTitle: target.itemTitle,
      }),
      [
        { text: t('common:cancel'), style: 'cancel' },
        { text: t('common:remove'), style: 'destructive', onPress: () => remove(close) },
      ],
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader
          action={{ label: t('common:cancel'), onPress: close }}
          icon="back"
          showBack={!!params.kind}
          subtitle={newCustom ? t('properties:screens.newCustomSubtitle') : target.itemTitle}
          title={
            editing
              ? t('properties:screens.editTitle')
              : newCustom
                ? t('properties:screens.newCustomTitle')
                : t('properties:screens.addTitle')
          }
          variant="modal"
        />
        {initial ? (
          <ScrollView
            contentContainerClassName="pb-6 pt-5"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View className="gap-1">
              <PropertyForm
                errorMessage={target.errorMessage}
                initial={initial}
                pending={target.pending}
                submitLabel={newCustom ? t('properties:screens.createCustom') : t('common:save')}
                typeLocked={!!editing}
                warrantyOrigin={
                  purchase?.type === 'date'
                    ? { date: purchase.date, isPurchaseDate: true }
                    : { date: today, isPurchaseDate: false }
                }
                onSubmit={(draft) => target.submit(draft, close)}
              />
              {editing && target.remove ? (
                <Button
                  disabled={target.pending}
                  icon="delete"
                  label={t('properties:screens.removeDetail')}
                  variant="link"
                  onPress={confirmRemove}
                />
              ) : null}
            </View>
          </ScrollView>
        ) : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}
