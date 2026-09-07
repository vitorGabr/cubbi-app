import { Spinner } from 'panelui-native/components/spinner';
import { Text } from 'panelui-native/primitives/text';
import { View } from 'react-native';

export function LoadingState({ label = 'Carregando...' }: { label?: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-3 px-8 py-12">
      <Spinner size="lg" />
      <Text className="text-center" muted size="sm">
        {label}
      </Text>
    </View>
  );
}
