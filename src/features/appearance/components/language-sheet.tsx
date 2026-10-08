import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Radio } from '@/shared/components/ui/radio';
import { Sheet } from '@/shared/components/ui/sheet';
import { useSheet } from '@/shared/hooks/use-sheet';
import { LOCALE_PREFERENCES, type LocalePreference } from '@/shared/i18n/locale';
import { useLocalePreference } from '@/shared/i18n/use-locale';
import { cn } from '@/shared/lib/cn';
import { haptics } from '@/shared/lib/haptics';

type LanguageSheetProps = {
  visible: boolean;
  onClose: () => void;
};

const OPTION_ICONS: Record<LocalePreference, AppIconName> = {
  system: 'device',
  'pt-BR': 'text',
  en: 'text',
  es: 'text',
};

export function LanguageSheet({ visible, onClose }: LanguageSheetProps) {
  const { t } = useTranslation(['common']);
  const { ref, present, dismiss, onDismiss } = useSheet();
  const [preference, setPreference] = useLocalePreference();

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
      title={t('common:language.title')}
      onDismiss={() => {
        onDismiss();
        onClose();
      }}>
      <View className="gap-1">
        {LOCALE_PREFERENCES.map((option) => {
          const selected = option === preference;
          const description = option === 'system' ? t('common:language.systemDescription') : null;

          return (
            <Pressable
              accessibilityLabel={t(`common:language.${option}`)}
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
                  {t(`common:language.${option}`)}
                </Text>
                {description ? (
                  <Text className="mt-0.5 font-sans text-footnote text-muted-foreground">
                    {description}
                  </Text>
                ) : null}
              </View>
              <Radio selected={selected} />
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}
