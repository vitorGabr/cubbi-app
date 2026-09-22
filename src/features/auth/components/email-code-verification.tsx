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
import { CodeInput, digitsOnly } from '@/shared/components/ui/code-input';
import { Divider } from '@/shared/components/ui/divider';
import { Spinner } from '@/shared/components/ui/spinner';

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
      <Divider className="pt-7" label={t('auth:verifyEmail.codeDivider')} />
      <CodeInput
        accessibilityLabel={t('auth:verifyEmail.codeAccessibilityLabel')}
        autoFocus={initialCode.length === 0}
        className="mt-5"
        disabled={verification.isPending}
        invalid={verification.isError}
        length={EMAIL_SIGN_IN_CODE_LENGTH}
        value={code}
        onChangeText={changeCode}
        onComplete={(completed) => verify({ email, code: completed })}
      />
      <View className="min-h-12 items-center justify-center pt-3">
        {verification.isPending ? (
          <Spinner size="sm" />
        ) : (
          <FormError message={verification.error?.message ?? resend.error?.message} />
        )}
      </View>

      <View className="flex-1" />

      <View className="flex-row items-center justify-center gap-1 pb-5.5">
        <Text className="font-sans text-subhead text-muted-foreground">
          {t('auth:verifyEmail.notReceived')}
        </Text>
        {countdown.canResend ? (
          <Pressable
            accessibilityRole="button"
            disabled={resend.isPending}
            hitSlop={8}
            onPress={resendEmail}>
            <Text className="font-sans-bold text-subhead text-primary">
              {resend.isPending ? t('auth:verifyEmail.resending') : t('auth:verifyEmail.resend')}
            </Text>
          </Pressable>
        ) : (
          <Text className="font-sans-bold text-subhead text-primary">
            {t('auth:verifyEmail.resendIn', {
              countdown: formatCountdown(countdown.remainingSeconds),
            })}
          </Text>
        )}
      </View>
    </View>
  );
}
