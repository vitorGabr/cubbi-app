import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { PropertyKindGrid } from '@/features/properties/components/property-kind-grid';
import {
  type PropertyTargetParams,
  usePropertyTarget,
} from '@/features/properties/hooks/use-property-target';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

export default function AddPropertyScreen() {
  const { t } = useTranslation(['properties', 'common']);
  const params = useLocalSearchParams<PropertyTargetParams>();
  const target = usePropertyTarget(params);

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <ScreenHeader
        action={{ label: t('common:close'), onPress: () => router.back() }}
        showBack={false}
        subtitle={target.itemTitle}
        title={t('properties:screens.addTitle')}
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
