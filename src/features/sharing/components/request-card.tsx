import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { EMPHASIS_MARK, splitAtEmphasis } from '@/features/sharing/services/emphasis';
import { formatRequestAge } from '@/features/sharing/services/relative-time';
import { firstNameOf } from '@/features/sharing/services/share-participants';
import type { ShareRequest } from '@/features/sharing/types/share-request.types';
import { Avatar } from '@/shared/components/ui/avatar';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';

type RequestCardProps = {
  request: ShareRequest;
  onKnow: () => void;
  onOpen: () => void;
};

export function RequestCard({ request, onKnow, onOpen }: RequestCardProps) {
  const { t } = useTranslation('requests');
  const { askedBy } = request;
  const { before, after } = splitAtEmphasis(
    t('card.askedBy', { name: EMPHASIS_MARK, time: formatRequestAge(request.createdAt) }),
  );

  return (
    <Card className="gap-3 px-4 py-3.5">
      <View className="flex-row items-center gap-2.5">
        <Avatar imageUri={askedBy.image} name={askedBy.name} size="sm" />
        <Text className="min-w-0 flex-1 font-sans text-footnote text-muted-foreground">
          {before}
          <Text className="font-sans-bold text-foreground">{firstNameOf(askedBy.name)}</Text>
          {after}
        </Text>
        <Badge label={t('card.badge')} variant="accent" />
      </View>
      <Text className="font-sans-extrabold text-lg tracking-snug text-foreground">
        {request.question}
      </Text>
      <View className="flex-row gap-2">
        <Button className="flex-1" label={t('card.iKnow')} size="sm" onPress={onKnow} />
        <Button
          className="flex-1"
          label={request.suggestion ? t('card.seeAnswer') : t('card.seeRequest')}
          size="sm"
          variant="secondary"
          onPress={onOpen}
        />
      </View>
    </Card>
  );
}
