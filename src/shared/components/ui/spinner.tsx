import { ActivityIndicator, type ActivityIndicatorProps } from 'react-native';

import { colors } from '@/shared/design/theme';

type SpinnerProps = Omit<ActivityIndicatorProps, 'size' | 'color'> & {
  size?: 'sm' | 'md' | 'lg';
  color?: string;
};

const sizes: Record<NonNullable<SpinnerProps['size']>, number> = {
  sm: 18,
  md: 24,
  lg: 32,
};

export function Spinner({ size = 'md', color = colors.primary, ...props }: SpinnerProps) {
  return <ActivityIndicator color={color} size={sizes[size]} {...props} />;
}
