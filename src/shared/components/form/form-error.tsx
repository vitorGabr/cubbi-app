import { Text } from 'react-native';

type FormErrorProps = {
  message?: string;
};

export function FormError({ message }: FormErrorProps) {
  if (!message) {
    return null;
  }

  return (
    <Text
      accessibilityLiveRegion="polite"
      className="rounded-md bg-destructive-muted px-4 py-3 font-sans-medium text-[13px] text-destructive">
      {message}
    </Text>
  );
}
