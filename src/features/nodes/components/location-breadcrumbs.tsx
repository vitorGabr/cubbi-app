import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text } from 'react-native';

import type { NodePathItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { cn } from '@/shared/lib/cn';

type LocationBreadcrumbsProps = {
  trail: readonly NodePathItem[];
  onNavigate: (trail: NodePathItem[]) => void;
};

export function LocationBreadcrumbs({ trail, onNavigate }: LocationBreadcrumbsProps) {
  const { t } = useTranslation(['nodes', 'common']);

  return (
    <ScrollView
      contentContainerClassName="items-center gap-1"
      horizontal
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}>
      <Crumb
        active={trail.length === 0}
        label={t('nodes:location.allEnvironments')}
        onPress={() => onNavigate([])}
      />
      {trail.map((step, index) => (
        <Fragment key={step.id}>
          <AppIcon colorClassName="accent-muted-foreground-3" name="chevron-right" size={12} />
          <Crumb
            active={index === trail.length - 1}
            label={step.title}
            onPress={() => onNavigate(trail.slice(0, index + 1))}
          />
        </Fragment>
      ))}
    </ScrollView>
  );
}

type CrumbProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

function Crumb({ label, active, onPress }: CrumbProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      className={cn(
        'max-w-44 rounded-full px-3 py-1.5 active:opacity-70',
        active ? 'bg-accent' : 'bg-secondary',
      )}
      hitSlop={4}
      onPress={onPress}>
      <Text
        className={cn(
          'text-footnote',
          active ? 'font-sans-bold text-primary' : 'font-sans-semibold text-muted-foreground',
        )}
        numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
