import { Text } from 'react-native';

import { links } from '@/shared/config/links';
import { openUrl } from '@/shared/lib/open-url';

type LegalFooterProps = {
  action?: string;
};

export function LegalFooter({ action = 'Ao continuar' }: LegalFooterProps) {
  return (
    <Text className="px-6 text-center font-sans text-[12px] leading-5 text-muted-foreground-3">
      {action}, você concorda com os{' '}
      <Text
        accessibilityRole="link"
        className="font-sans-bold text-muted-foreground"
        onPress={() => void openUrl(links.termsOfUse)}>
        Termos de Uso
      </Text>{' '}
      e a{' '}
      <Text
        accessibilityRole="link"
        className="font-sans-bold text-muted-foreground"
        onPress={() => void openUrl(links.privacyPolicy)}>
        Política de Privacidade
      </Text>
      .
    </Text>
  );
}
