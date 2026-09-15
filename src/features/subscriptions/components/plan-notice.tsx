import { Text, View } from 'react-native';

export function PlanNotice({ text }: { text: string }) {
  return (
    <View className="rounded-lg bg-inset px-4 py-3.5">
      <Text className="text-center font-sans text-[14px] leading-5 text-muted-foreground">
        {text}
      </Text>
    </View>
  );
}
