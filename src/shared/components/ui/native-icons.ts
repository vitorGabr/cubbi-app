import type { ImageSourcePropType } from 'react-native';

export const nativeIcons = {
  back: require('@/assets/native-icons/chevron-left.png'),
  close: require('@/assets/native-icons/x.png'),
  'more-vertical': require('@/assets/native-icons/ellipsis-vertical.png'),
  'new-chat': require('@/assets/native-icons/square-pen.png'),
} satisfies Record<string, ImageSourcePropType>;

export type NativeIconName = keyof typeof nativeIcons;
