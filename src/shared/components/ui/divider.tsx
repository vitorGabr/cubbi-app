import { Separator } from 'panelui-native';

/** Régua horizontal com rótulo centralizado ("ou", "ou descreva"). */
export function Divider({ label, className }: { label?: string; className?: string }) {
  return (
    <Separator className={className} labelClassName="font-semibold text-muted-foreground-3">
      {label}
    </Separator>
  );
}
