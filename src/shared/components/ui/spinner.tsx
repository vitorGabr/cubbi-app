import { ActivityIndicator, type ActivityIndicatorProps } from 'react-native';

type SpinnerProps = Omit<ActivityIndicatorProps, 'size' | 'color'> & {
  size?: 'sm' | 'md' | 'lg';
  color?: string;
  colorClassName?: string;
};

const sizes: Record<NonNullable<SpinnerProps['size']>, number> = {
  sm: 18,
  md: 24,
  lg: 32,
};

export function Spinner({ size = 'md', color, colorClassName, ...props }: SpinnerProps) {
  return (
    <ActivityIndicator
      color={color}
      colorClassName={color === undefined ? (colorClassName ?? 'accent-primary') : undefined}
      size={sizes[size]}
      {...props}
    />
  );
}
