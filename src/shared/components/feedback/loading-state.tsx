import { Text, View } from 'react-native';

import { Spinner } from '@/shared/components/ui/spinner';

export function LoadingState({ label = 'Carregando...' }: { label?: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-3 px-8 py-12">
      <Spinner size="lg" />
      <Text className="text-center font-sans text-[14px] text-muted-foreground">{label}</Text>
    </View>
  );
}
