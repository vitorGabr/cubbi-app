import { Text } from 'react-native';

export function SubscriptionError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Text className="text-center font-sans text-[14px] leading-5 text-destructive-foreground">
      {message}
    </Text>
  );
}
