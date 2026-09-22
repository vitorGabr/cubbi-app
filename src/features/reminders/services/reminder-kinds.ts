import type { ReminderKind } from '@/features/reminders/types/reminder.types';
import type { EnvironmentTint, Icon3DName } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import { t } from '@/shared/i18n/translate';

export type ReminderKindOption = {
  kind: ReminderKind;
  label: string;

  shortLabel: string;
  description: string;
  icon: Icon3DName;

  tint: EnvironmentTint;
};

type ReminderKindVisual = Pick<ReminderKindOption, 'kind' | 'icon' | 'tint'> & {
  manual: boolean;
};

const REMINDER_KIND_VISUALS: ReminderKindVisual[] = [
  { kind: 'confirm', icon: 'localizacao', tint: 'mint', manual: true },
  { kind: 'return', icon: 'caixa-aberta', tint: 'peach', manual: true },
  { kind: 'expiry', icon: 'bloco-de-notas', tint: 'yellow', manual: true },
  { kind: 'warranty', icon: 'documentos', tint: 'blue', manual: false },
];

function withLabels({ kind, icon, tint }: ReminderKindVisual): ReminderKindOption {
  const visual = { kind, icon, tint };

  return {
    ...visual,
    label: t(`reminders:kinds.${visual.kind}.label`),
    shortLabel: t(`reminders:kinds.${visual.kind}.shortLabel`),
    description: t(`reminders:kinds.${visual.kind}.description`),
  };
}

export function reminderKindOptions(): ReminderKindOption[] {
  return REMINDER_KIND_VISUALS.filter((visual) => visual.manual).map(withLabels);
}

export function reminderKindOption(kind: ReminderKind): ReminderKindOption {
  const visual =
    REMINDER_KIND_VISUALS.find((option) => option.kind === kind) ?? REMINDER_KIND_VISUALS[0]!;

  return withLabels(visual);
}
