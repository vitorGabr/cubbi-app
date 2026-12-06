import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Sheet } from '@/shared/components/ui/sheet';
import { useSheet } from '@/shared/hooks/use-sheet';
import { cn } from '@/shared/lib/cn';

export type AddAction = 'camera' | 'gallery' | 'environment' | 'reminder' | 'loan';

type AddSheetProps = {
  visible: boolean;
  onSelect: (action: AddAction) => void;
  onClose: () => void;
};

export function AddSheet({ visible, onSelect, onClose }: AddSheetProps) {
  const { t } = useTranslation('command');
  const { ref, present, dismiss, onDismiss } = useSheet();

  useEffect(() => {
    if (visible) {
      present();
    } else {
      dismiss();
    }
  }, [visible, present, dismiss]);

  return (
    <Sheet
      ref={ref}
      title={t('add.title')}
      onDismiss={() => {
        onDismiss();
        onClose();
      }}>
      <View className="gap-4 pb-2">
        <View className="flex-row gap-2.5">
          <CaptureTile
            icon="camera"
            label={t('add.camera')}
            prominent
            onPress={() => onSelect('camera')}
          />
          <CaptureTile
            icon="gallery"
            label={t('add.gallery')}
            onPress={() => onSelect('gallery')}
          />
        </View>
        <View>
          <AddRow
            hint={t('add.environmentHint')}
            icon="box"
            label={t('add.environment')}
            onPress={() => onSelect('environment')}
          />
          <AddRow
            hint={t('add.reminderHint')}
            icon="clock"
            label={t('add.reminder')}
            onPress={() => onSelect('reminder')}
          />
          <AddRow
            hint={t('add.loanHint')}
            icon="swap"
            label={t('add.loan')}
            onPress={() => onSelect('loan')}
          />
        </View>
      </View>
    </Sheet>
  );
}

type CaptureTileProps = {
  icon: AppIconName;
  label: string;
  prominent?: boolean;
  onPress: () => void;
};

function CaptureTile({ icon, label, prominent = false, onPress }: CaptureTileProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className={cn(
        'h-26 flex-1 justify-between rounded-2xl p-4 active:opacity-85',
        prominent ? 'bg-primary' : 'bg-pill',
      )}
      onPress={onPress}>
      <AppIcon
        colorClassName={prominent ? 'accent-primary-foreground' : 'accent-pill-foreground'}
        name={icon}
        size={26}
        strokeWidth={1.9}
      />
      <Text
        className={cn(
          'font-sans-semibold text-subhead',
          prominent ? 'text-primary-foreground' : 'text-pill-foreground',
        )}>
        {label}
      </Text>
    </Pressable>
  );
}

type AddRowProps = {
  icon: AppIconName;
  label: string;
  hint: string;
  onPress: () => void;
};

function AddRow({ icon, label, hint, onPress }: AddRowProps) {
  return (
    <Pressable
      accessibilityHint={hint}
      accessibilityLabel={label}
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 rounded-xl px-2 py-3 active:bg-secondary"
      onPress={onPress}>
      <AppIcon name={icon} size={22} />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-sans-medium text-subhead text-foreground">{label}</Text>
        <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
          {hint}
        </Text>
      </View>
    </Pressable>
  );
}
