import { Text, View } from 'react-native';

import type { SharePerson } from '@/features/sharing/types/share.types';
import { Avatar } from '@/shared/components/ui/avatar';
import { cn } from '@/shared/lib/cn';

type RequestBubbleProps = {
  person: SharePerson;
  body: string;
  own: boolean;
};

export function RequestBubble({ person, body, own }: RequestBubbleProps) {
  return (
    <View className={cn('items-end gap-2.5', own ? 'flex-row-reverse' : 'flex-row')}>
      <Avatar imageUri={person.image} name={person.name} size="sm" />
      <View
        className={cn(
          'max-w-[75%] rounded-xl px-3.5 py-2.5',
          own ? 'rounded-br-xs bg-primary' : 'rounded-bl-xs border border-border-soft bg-card',
        )}>
        <Text
          className={cn(
            'font-sans text-subhead leading-5.5',
            own ? 'text-primary-foreground' : 'text-foreground',
          )}>
          {body}
        </Text>
      </View>
    </View>
  );
}
