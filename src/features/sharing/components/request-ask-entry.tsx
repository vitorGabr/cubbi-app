import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ListGroup, ListRow } from '@/shared/components/ui/list-row';

type RequestAskEntryProps = {
  shareId: string;
};

export function RequestAskEntry({ shareId }: RequestAskEntryProps) {
  const { t } = useTranslation('requests');

  return (
    <ListGroup>
      <ListRow
        icon3d="localizacao"
        subtitle={t('ask.entrySubtitle')}
        title={t('ask.entryTitle')}
        onPress={() => router.push(`/shares/${shareId}/requests/new`)}
      />
    </ListGroup>
  );
}
