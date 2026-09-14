import type { ImageSourcePropType } from 'react-native';

export const nativeIcons = {
  'add-tab': require('@/assets/native-icons/add-tab.png'),
  back: require('@/assets/native-icons/chevron-left.png'),
  close: require('@/assets/native-icons/x.png'),
  home: require('@/assets/native-icons/house.png'),
  'home-selected': require('@/assets/native-icons/house-selected.png'),
  more: require('@/assets/native-icons/ellipsis.png'),
  'more-selected': require('@/assets/native-icons/ellipsis-selected.png'),
  'more-vertical': require('@/assets/native-icons/ellipsis-vertical.png'),
  settings: require('@/assets/native-icons/settings.png'),
} satisfies Record<string, ImageSourcePropType>;

export type NativeIconName = keyof typeof nativeIcons;
