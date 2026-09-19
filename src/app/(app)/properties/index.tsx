import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';

import { PropertyKindGrid } from '@/features/properties/components/property-kind-grid';
import {
  type PropertyTargetParams,
  usePropertyTarget,
} from '@/features/properties/hooks/use-property-target';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function AddPropertyScreen() {
  const params = useLocalSearchParams<PropertyTargetParams>();
  const target = usePropertyTarget(params);

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <ScreenHeader
        action={{ label: 'Fechar', onPress: () => router.back() }}
        showBack={false}
        subtitle={target.itemTitle}
        title="Adicionar detalhe"
        variant="modal"
      />
      <ScrollView
        contentContainerClassName="pb-6 pt-4"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <PropertyKindGrid
          existing={target.properties}
          onSelect={(kind) =>
            router.push({ pathname: '/properties/edit', params: { ...params, kind } })
          }
        />
      </ScrollView>
    </Screen>
  );
}
