import {
  Chip as PanelChip,
  type ChipProps as PanelChipProps,
} from 'panelui-native/components/chip';

import { cn } from '@/shared/lib/cn';

type ChipProps = Omit<PanelChipProps, 'children' | 'variant'> & {
  label: string;
  dashed?: boolean;
};

export function Chip({ label, dashed = false, selected, className, ...props }: ChipProps) {
  return (
    <PanelChip
      selected={selected}
      variant="outline"
      className={cn(
        !selected && 'bg-card',
        dashed && 'border-dashed border-border-strong',
        className,
      )}
      {...props}>
      {label}
    </PanelChip>
  );
}
