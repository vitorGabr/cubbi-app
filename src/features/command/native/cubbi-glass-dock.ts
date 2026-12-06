import { requireNativeView, requireOptionalNativeModule } from 'expo';
import type { ComponentType } from 'react';
import { Platform, type NativeSyntheticEvent, type ViewProps } from 'react-native';

type GlassColorScheme = 'light' | 'dark';

type GlassDockModule = {
  isLiquidGlassAvailable: boolean;
};

export type NativeTabItem = {
  symbol: string;
  selectedSymbol: string;
  label: string;
};

type GlassTabBarProps = ViewProps & {
  items: NativeTabItem[];
  selectedIndex: number;
  itemWidth: number;
  itemSpacing: number;
  colorScheme: GlassColorScheme;
  activeColor: string;
  inactiveColor: string;
  indicatorColor: string;
  lensTintColor: string;
  onSelectTab: (event: NativeSyntheticEvent<{ index: number }>) => void;
};

type GlassSearchBarProps = ViewProps & {
  value: string;
  placeholder: string;
  maxLength: number;
  colorScheme: GlassColorScheme;
  foregroundColor: string;
  placeholderColor: string;
  accentColor: string;
  accentForegroundColor: string;
  outlineColor: string;
  glassTintColor: string;
  addLabel: string;
  voiceLabel: string;
  submitLabel: string;
  onChangeText: (event: NativeSyntheticEvent<{ text: string }>) => void;
  onSubmit: (event: NativeSyntheticEvent<{ text: string }>) => void;
  onPressAdd: () => void;
  onPressVoice: () => void;
};

const MODULE_NAME = 'CubbiGlassDock';

const glassDock =
  Platform.OS === 'ios' ? requireOptionalNativeModule<GlassDockModule>(MODULE_NAME) : null;

export const GlassTabBarView: ComponentType<GlassTabBarProps> | null = glassDock
  ? requireNativeView<GlassTabBarProps>(MODULE_NAME, 'GlassTabBarView')
  : null;

export const GlassSearchBarView: ComponentType<GlassSearchBarProps> | null = glassDock
  ? requireNativeView<GlassSearchBarProps>(MODULE_NAME, 'GlassSearchBarView')
  : null;

export const hasNativeGlassDock = GlassTabBarView !== null && GlassSearchBarView !== null;
