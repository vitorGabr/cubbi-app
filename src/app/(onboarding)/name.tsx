import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';

import { ProfileNameForm } from '@/features/auth/forms/profile-name-form';
import { Screen } from '@/shared/components/ui/screen';

export default function OnboardingNameScreen() {
  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerClassName="grow"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View className="gap-2 pt-14">
            <Text className="font-sans-bold text-[15px] text-primary">Prazer em te conhecer</Text>
            <Text className="font-sans-extrabold text-[30px] leading-[35px] tracking-[-0.9px] text-foreground">
              Como podemos te chamar?
            </Text>
            <Text className="font-sans text-[15px] text-muted-foreground">
              Você pode mudar isso depois no perfil.
            </Text>
          </View>
          <ProfileNameForm />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
