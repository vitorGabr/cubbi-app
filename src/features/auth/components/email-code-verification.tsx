import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  useRequestEmailSignInMutation,
  useVerifyEmailSignInMutation,
} from '@/features/auth/hooks/use-email-sign-in-mutations';
import { useResendCountdown } from '@/features/auth/hooks/use-resend-countdown';
import { EMAIL_SIGN_IN_CODE_LENGTH } from '@/features/auth/schemas/auth.schema';
import { formatCountdown } from '@/features/auth/services/resend-countdown';
import { FormError } from '@/shared/components/form';
import { Button } from '@/shared/components/ui/button';
import { CodeInput, digitsOnly } from '@/shared/components/ui/code-input';
import { Divider } from '@/shared/components/ui/divider';

type EmailCodeVerificationProps = {
  email: string;
  linkedCode?: string;
};

export function EmailCodeVerification({ email, linkedCode }: EmailCodeVerificationProps) {
  const { t } = useTranslation(['auth']);
  const initialCode = digitsOnly(linkedCode ?? '', EMAIL_SIGN_IN_CODE_LENGTH);
  const [code, setCode] = useState(initialCode);
  const verification = useVerifyEmailSignInMutation();
  const resend = useRequestEmailSignInMutation();
  const countdown = useResendCountdown();
  const { mutate: verify } = verification;
  const linkAttempted = useRef(false);

  useEffect(() => {
    if (initialCode.length === EMAIL_SIGN_IN_CODE_LENGTH && !linkAttempted.current) {
      linkAttempted.current = true;
      verify({ email, code: initialCode });
    }
  }, [email, initialCode, verify]);

  function changeCode(next: string): void {
    verification.reset();
    setCode(next);
  }

  function resendEmail(): void {
    verification.reset();
    setCode('');
    resend.mutate({ email }, { onSuccess: countdown.restart });
  }

  return (
    <View className="flex-1">
      <Divider className="pt-9" label={t('auth:verifyEmail.codeDivider')} />
      <CodeInput
        accessibilityLabel={t('auth:verifyEmail.codeAccessibilityLabel')}
        autoFocus={initialCode.length === 0}
        className="mt-7"
        disabled={verification.isPending}
        invalid={verification.isError}
        length={EMAIL_SIGN_IN_CODE_LENGTH}
        value={code}
        onChangeText={changeCode}
        onComplete={(completed) => verify({ email, code: completed })}
      />
      <View className="gap-3 pt-6.5">
        <View className="flex-row items-center justify-center gap-1">
          <Text className="font-sans text-sm text-muted-foreground">
            {t('auth:verifyEmail.notReceived')}
          </Text>
          {countdown.canResend ? (
            <Pressable
              accessibilityRole="button"
              disabled={resend.isPending}
              hitSlop={8}
              onPress={resendEmail}>
              <Text className="font-sans-semibold text-sm text-primary">
                {resend.isPending ? t('auth:verifyEmail.resending') : t('auth:verifyEmail.resend')}
              </Text>
            </Pressable>
          ) : (
            <Text className="font-sans text-sm text-foreground">
              {t('auth:verifyEmail.resendIn', {
                countdown: formatCountdown(countdown.remainingSeconds),
              })}
            </Text>
          )}
        </View>
        <FormError message={verification.error?.message ?? resend.error?.message} />
      </View>

      <View className="min-h-8 flex-1" />

      <Button
        disabled={code.length < EMAIL_SIGN_IN_CODE_LENGTH}
        label={t('auth:verifyEmail.submit')}
        pending={verification.isPending}
        size="lg"
        onPress={() => verify({ email, code })}
      />
    </View>
  );
}
