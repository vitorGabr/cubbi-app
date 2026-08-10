import { ActivityIndicator, Text, View } from 'react-native';

import { colors } from '@/shared/design/theme';

export function LoadingState({ label = 'Carregando...' }: { label?: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-3 px-8 py-12">
      <ActivityIndicator color={colors.brand} size="large" />
      <Text className="text-center font-jakarta text-[13px] text-muted">{label}</Text>
    </View>
  );
}
