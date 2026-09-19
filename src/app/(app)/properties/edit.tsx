import { useLocalSearchParams, useNavigation } from 'expo-router';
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

type EditPropertyParams = PropertyTargetParams & { kind?: PropertyKind };

export default function EditPropertyScreen() {
  const params = useLocalSearchParams<EditPropertyParams>();
  const navigation = useNavigation();
  const target = usePropertyTarget(params);
  const today = toIsoDate(new Date());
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
      `Remover ${propertyLabel(editing)}?`,
      `“${formatPropertyValue(editing.kind, editing.value)}” sai de ${target.itemTitle}. Você pode adicionar de novo depois.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Remover', style: 'destructive', onPress: () => remove(close) },
      ],
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader
          action={{ label: 'Cancelar', onPress: close }}
          icon="back"
          showBack={!!params.kind}
          subtitle={newCustom ? 'Crie uma informação só sua' : target.itemTitle}
          title={editing ? 'Editar detalhe' : newCustom ? 'Novo detalhe' : 'Adicionar detalhe'}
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
                submitLabel={newCustom ? 'Criar detalhe' : 'Salvar'}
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
                  label="Remover detalhe"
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
