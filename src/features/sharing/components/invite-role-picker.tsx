import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { ShareKind, ShareRole } from '@/features/sharing/types/share.types';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { SegmentedControl } from '@/shared/components/ui/segmented-control';
import { Text } from '@/shared/components/ui/text';

type InviteRolePickerProps = {
  kind: ShareKind;
  role: ShareRole;
  onChange: (role: ShareRole) => void;
};

export function InviteRolePicker({ kind, role, onChange }: InviteRolePickerProps) {
  const { t } = useTranslation('invites');
  const options = [
    { value: 'editor', label: t('invite.role.editor') },
    { value: 'viewer', label: t('invite.role.viewer') },
  ] as const;

  return (
    <View className="gap-2.5">
      <SectionTitle title={t('invite.role.title')} variant="overline" />
      <SegmentedControl options={options} value={role} onChange={onChange} />
      <Text variant="caption">{t(`invite.role.hint.${kind}.${role}`)}</Text>
    </View>
  );
}
