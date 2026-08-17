import { type PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { ScreenHeader } from '@/shared/components/ui/screen-header';

const StyledSafeAreaView = withUniwind(SafeAreaView);

type AuthScreenProps = PropsWithChildren<{
  title: string;
  showClose?: boolean;
}>;

export function AuthScreen({ title, children, showClose = false }: AuthScreenProps) {
  return (
    <StyledSafeAreaView className="flex-1 bg-white" edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="mx-auto w-full max-w-2xl flex-1">
          <ScreenHeader icon="close" showBack={showClose} title={title} variant="modal" />
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="grow px-6 pb-4 pt-7">
            {children}
          </ScrollView>
          <Text className="px-8 pb-6 pt-2 text-center font-sans text-xs leading-[19px] text-muted-foreground-3">
            Ao continuar, você concorda com os{' '}
            <Text className="font-sans-bold text-muted-foreground underline">Termos de Uso</Text> e
            a{' '}
            <Text className="font-sans-bold text-muted-foreground underline">
              Política de Privacidade
            </Text>
            .
          </Text>
        </View>
      </KeyboardAvoidingView>
    </StyledSafeAreaView>
  );
}
