import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { HouseLoanSummary } from '@/features/sharing/services/house-summary';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';
import { Icon3D, type Icon3DName } from '@/shared/components/ui/icon-3d';

type ShareOverviewCardsProps = {
  loans: HouseLoanSummary;
  roomsSubtitle: string;
  onOpenLoans: () => void;
  onOpenRooms: () => void;
};

export function ShareOverviewCards({
  loans,
  roomsSubtitle,
  onOpenLoans,
  onOpenRooms,
}: ShareOverviewCardsProps) {
  const { t } = useTranslation('requests');
  const { t: tSharing } = useTranslation('sharing');

  return (
    <View className="flex-row gap-2.5">
      <OverviewCard
        icon3d="livro"
        subtitle={t('loans.out', { count: loans.out })}
        title={t('loans.title')}
        trailing={
          loans.overdue > 0 ? (
            <View className="rounded-xs bg-destructive-soft px-2 py-1">
              <Text className="font-sans-extrabold text-2xs text-destructive-foreground">
                {t('loans.overdue', { count: loans.overdue })}
              </Text>
            </View>
          ) : (
            <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
          )
        }
        onPress={onOpenLoans}
      />
      <OverviewCard
        icon3d="sofa"
        subtitle={roomsSubtitle}
        title={tSharing('detail.rooms')}
        trailing={
          <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={16} />
        }
        onPress={onOpenRooms}
      />
    </View>
  );
}

type OverviewCardProps = {
  icon3d: Icon3DName;
  title: string;
  subtitle: string;
  trailing: ReactNode;
  onPress: () => void;
};

function OverviewCard({ icon3d, title, subtitle, trailing, onPress }: OverviewCardProps) {
  return (
    <Card className="flex-1 gap-1 px-3.5 py-3" variant="outlined" onPress={onPress}>
      <View className="flex-row items-center justify-between">
        <Icon3D name={icon3d} size={36} />
        {trailing}
      </View>
      <Text className="mt-1 font-sans-bold text-subhead text-foreground" numberOfLines={1}>
        {title}
      </Text>
      <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={2}>
        {subtitle}
      </Text>
    </Card>
  );
}
