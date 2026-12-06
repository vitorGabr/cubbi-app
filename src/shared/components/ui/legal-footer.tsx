import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { links } from '@/shared/config/links';
import { openUrl } from '@/shared/lib/open-url';

type LegalFooterProps = {
  action?: string;
};

export function LegalFooter({ action }: LegalFooterProps) {
  const { t } = useTranslation('ui');

  return (
    <Text className="px-2 text-center font-sans text-xs leading-4.5 text-muted-foreground">
      {t('legalFooter.agreement', { action: action ?? t('legalFooter.defaultAction') })}
      <Text
        accessibilityRole="link"
        className="font-sans-medium text-foreground underline"
        onPress={() => void openUrl(links.termsOfUse)}>
        {t('legalFooter.termsOfUse')}
      </Text>
      {t('legalFooter.and')}
      <Text
        accessibilityRole="link"
        className="font-sans-medium text-foreground underline"
        onPress={() => void openUrl(links.privacyPolicy)}>
        {t('legalFooter.privacyPolicy')}
      </Text>
      {t('legalFooter.end')}
    </Text>
  );
}
