import type { ImageSourcePropType } from 'react-native';

export const nativeIcons = {
  back: require('@/assets/native-icons/chevron-left.png'),
  close: require('@/assets/native-icons/x.png'),
  'more-vertical': require('@/assets/native-icons/ellipsis-vertical.png'),
  'new-chat': require('@/assets/native-icons/square-pen.png'),
  'nav-add': require('@/assets/native-icons/nav-add.png'),
  'nav-home': require('@/assets/native-icons/nav-home.png'),
  'nav-more': require('@/assets/native-icons/nav-more.png'),
} satisfies Record<string, ImageSourcePropType>;

export type NativeIconName = keyof typeof nativeIcons;
