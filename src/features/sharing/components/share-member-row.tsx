import type { ShareParticipant } from '@/features/sharing/services/share-participants';
import { Avatar } from '@/shared/components/ui/avatar';
import { ListRow } from '@/shared/components/ui/list-row';

type ShareMemberRowProps = {
  participant: Pick<ShareParticipant, 'name' | 'imageUri'>;
  subtitle: string;
  value?: string;
  onPress?: () => void;
};

export function ShareMemberRow({ participant, subtitle, value, onPress }: ShareMemberRowProps) {
  return (
    <ListRow
      leading={<Avatar imageUri={participant.imageUri} name={participant.name} size="md" />}
      subtitle={subtitle}
      title={participant.name}
      value={value}
      onPress={onPress}
    />
  );
}
