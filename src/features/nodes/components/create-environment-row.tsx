import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

import { AppIcon } from '@/shared/components/ui/app-icon';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { cn } from '@/shared/lib/cn';

type CreateEnvironmentRowProps = {
  onPress: () => void;
  className?: string;
};

export function CreateEnvironmentRow({ onPress, className }: CreateEnvironmentRowProps) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <Pressable
      accessibilityRole="button"
      className={cn(
        'flex-row items-center gap-3 rounded-lg border-[1.5px] border-dashed border-border-strong px-3 py-1.5 active:bg-secondary',
        className,
      )}
      onPress={onPress}>
      <Icon3D name="caixa-aberta" size={44} />
      <Text className="flex-1 font-sans-bold text-subhead text-primary">
        {t('nodes:environments.createNew')}
      </Text>
      <AppIcon colorClassName="accent-primary" name="add" size={20} strokeWidth={2.4} />
    </Pressable>
  );
}
