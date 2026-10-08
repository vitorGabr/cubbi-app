import { Text, View } from 'react-native';

import type { ShareParticipant } from '@/features/sharing/services/share-participants';
import { Avatar } from '@/shared/components/ui/avatar';
import { cn } from '@/shared/lib/cn';

type StackPerson = Pick<ShareParticipant, 'key' | 'name' | 'imageUri'>;

type StackSize = 'sm' | 'lg';

type ShareAvatarStackProps = {
  people: readonly StackPerson[];
  size?: StackSize;
  max?: number;
};

const DEFAULT_MAX = 3;

const overlapClasses: Record<StackSize, string> = {
  sm: '-ml-2',
  lg: '-ml-3.5',
};

const overflowClasses: Record<StackSize, string> = {
  sm: 'h-8 w-8',
  lg: 'h-[54px] w-[54px]',
};

export function ShareAvatarStack({
  people,
  size = 'sm',
  max = DEFAULT_MAX,
}: ShareAvatarStackProps) {
  const visible = people.slice(0, max);
  const hidden = people.length - visible.length;

  return (
    <View className="flex-row items-center">
      {visible.map((person, index) => (
        <View
          className={cn('rounded-full border-2 border-card', index > 0 && overlapClasses[size])}
          key={person.key}>
          <Avatar imageUri={person.imageUri} name={person.name} size={size} />
        </View>
      ))}
      {hidden > 0 ? (
        <View
          className={cn(
            'items-center justify-center rounded-full border-2 border-card bg-secondary',
            overlapClasses[size],
            overflowClasses[size],
          )}>
          <Text className="font-sans-bold text-xs text-muted-foreground">{'+' + hidden}</Text>
        </View>
      ) : null}
    </View>
  );
}
