import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

type OnboardingItemCardProps = {
  art: ReactNode;
  artClassName: string;
  title: string;
  location?: string;
  trailing?: ReactNode;
  children?: ReactNode;
};

export function OnboardingItemCard({
  art,
  artClassName,
  title,
  location,
  trailing,
  children,
}: OnboardingItemCardProps) {
  return (
    <View className="gap-3 rounded-2xl border border-border bg-card p-3.5">
      <View className="flex-row items-center gap-3.5">
        <View className={cn('items-center justify-center rounded-md', artClassName)}>{art}</View>
        <View className="min-w-0 flex-1 gap-0.75">
          <Text className="font-sans-semibold text-subhead text-foreground" numberOfLines={1}>
            {title}
          </Text>
          {location ? (
            <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
              {location}
            </Text>
          ) : null}
        </View>
        {trailing}
      </View>
      {children}
    </View>
  );
}
