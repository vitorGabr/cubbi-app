import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useThemePreference } from '@/features/appearance/hooks/use-theme-preference';
import {
  THEME_PREFERENCES,
  type ThemePreference,
} from '@/features/appearance/services/theme-preference';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Radio } from '@/shared/components/ui/radio';
import { Sheet } from '@/shared/components/ui/sheet';
import { useSheet } from '@/shared/hooks/use-sheet';
import { cn } from '@/shared/lib/cn';
import { haptics } from '@/shared/lib/haptics';

type AppearanceSheetProps = {
  visible: boolean;
  onClose: () => void;
};

const OPTION_ICONS: Record<ThemePreference, AppIconName> = {
  system: 'device',
  light: 'sun',
  dark: 'moon',
};

export function AppearanceSheet({ visible, onClose }: AppearanceSheetProps) {
  const { t } = useTranslation(['settings']);
  const { ref, present, dismiss, onDismiss } = useSheet();
  const [preference, setPreference] = useThemePreference();

  useEffect(() => {
    if (visible) {
      present();
    } else {
      dismiss();
    }
  }, [visible, present, dismiss]);

  return (
    <Sheet
      actionLabel=""
      ref={ref}
      title={t('settings:appearance.title')}
      onDismiss={() => {
        onDismiss();
        onClose();
      }}>
      <View className="gap-1">
        {THEME_PREFERENCES.map((option) => {
          const selected = option === preference;

          return (
            <Pressable
              accessibilityLabel={t(`settings:appearance.options.${option}.title`)}
              accessibilityRole="radio"
              accessibilityState={{ selected, checked: selected }}
              key={option}
              className="min-h-16 flex-row items-center gap-3.5 rounded-lg px-3 active:bg-secondary"
              onPress={() => {
                if (!selected) {
                  haptics.selection();
                }
                setPreference(option);
              }}>
              <View
                className={cn(
                  'h-11 w-11 items-center justify-center rounded-md',
                  selected ? 'bg-accent' : 'bg-secondary',
                )}>
                <AppIcon
                  colorClassName={selected ? 'accent-accent-foreground' : 'accent-foreground'}
                  name={OPTION_ICONS[option]}
                  size={20}
                />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-sans-semibold text-base text-foreground">
                  {t(`settings:appearance.options.${option}.title`)}
                </Text>
                <Text className="mt-0.5 font-sans text-footnote text-muted-foreground">
                  {t(`settings:appearance.options.${option}.description`)}
                </Text>
              </View>
              <Radio selected={selected} />
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}
