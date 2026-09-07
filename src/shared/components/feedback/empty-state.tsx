import { EmptyState as PanelEmptyState } from 'panelui-native/components/empty-state';

import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Button } from '@/shared/components/ui/button';
import { colors } from '@/shared/design/theme';

type EmptyStateProps = {
  icon?: AppIconName;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon = 'inventory',
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <PanelEmptyState>
      <PanelEmptyState.Header>
        <PanelEmptyState.Media className="h-16 w-16 -rotate-4 rounded-xl bg-accent">
          <AppIcon color={colors.accentForeground} name={icon} size={30} />
        </PanelEmptyState.Media>
        <PanelEmptyState.Title>{title}</PanelEmptyState.Title>
        <PanelEmptyState.Description>{description}</PanelEmptyState.Description>
      </PanelEmptyState.Header>
      {actionLabel && onAction ? (
        <PanelEmptyState.Content>
          <Button className="px-8" label={actionLabel} onPress={onAction} />
        </PanelEmptyState.Content>
      ) : null}
    </PanelEmptyState>
  );
}
