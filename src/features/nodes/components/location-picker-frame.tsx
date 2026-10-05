import type { PropsWithChildren, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';

type LocationPickerFrameProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  nested?: boolean;
  footer?: ReactNode;
  onClose: () => void;
}>;

export function LocationPickerFrame({
  title,
  subtitle,
  nested = false,
  footer,
  onClose,
  children,
}: LocationPickerFrameProps) {
  const { t } = useTranslation('common');

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader
          action={{ label: t('cancel'), onPress: onClose }}
          icon="back"
          showBack={nested}
          subtitle={subtitle}
          title={title}
          variant="modal"
        />
        <ScrollView
          contentContainerClassName="gap-3.5 pb-6 pt-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
        {footer ? <View className="pb-2 pt-3">{footer}</View> : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}
