import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useCSSVariable, useUniwind } from 'uniwind';

import { GlassSearchBarView } from '@/features/command/native/cubbi-glass-dock';

const SEARCH_BAR_HEIGHT = { height: 46 } as const;

type NativeSearchBarProps = {
  value: string;
  maxLength: number;
  submitLabel: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  onAdd: () => void;
  onVoice: () => void;
};

export function NativeSearchBar({
  value,
  maxLength,
  submitLabel,
  onChangeText,
  onSubmit,
  onAdd,
  onVoice,
}: NativeSearchBarProps) {
  const { t } = useTranslation('nodes');
  const { theme } = useUniwind();
  const [foreground, placeholder, accent, accentForeground, outline, glass] = useCSSVariable([
    '--color-foreground',
    '--color-command-inactive',
    '--color-primary',
    '--color-primary-foreground',
    '--color-command-outline',
    '--color-command-glass',
  ]) as [string, string, string, string, string, string];

  if (!GlassSearchBarView) return null;

  return (
    <View className="rounded-full shadow-command dark:shadow-none">
      <GlassSearchBarView
        accentColor={accent}
        accentForegroundColor={accentForeground}
        addLabel={t('commandBar.add')}
        colorScheme={theme === 'dark' ? 'dark' : 'light'}
        foregroundColor={foreground}
        glassTintColor={glass}
        maxLength={maxLength}
        outlineColor={outline}
        placeholder={t('commandBar.placeholder')}
        placeholderColor={placeholder}
        style={SEARCH_BAR_HEIGHT}
        submitLabel={submitLabel}
        value={value}
        voiceLabel={t('commandBar.voice')}
        onChangeText={(event) => onChangeText(event.nativeEvent.text)}
        onPressAdd={onAdd}
        onPressVoice={onVoice}
        onSubmit={onSubmit}
      />
    </View>
  );
}
