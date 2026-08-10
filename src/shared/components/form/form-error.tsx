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
      className="rounded-input bg-danger-soft px-4 py-3 font-jakarta-medium text-[13px] text-danger">
      {message}
    </Text>
  );
}
