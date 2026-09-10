import type { ReminderKind } from '@/features/reminders/types/reminder.types';
import type { EnvironmentTint, Icon3DName } from '@/shared/components/ui/icon-3d/icon-3d.catalog';

export type ReminderKindOption = {
  kind: ReminderKind;
  label: string;

  shortLabel: string;
  description: string;
  icon: Icon3DName;

  tint: EnvironmentTint;
};

export const REMINDER_KIND_OPTIONS: ReminderKindOption[] = [
  {
    kind: 'confirm',
    label: 'Confirmar que ainda tá aqui',
    shortLabel: 'Confirmar o lugar',
    description: 'Evita que o cadastro fique desatualizado',
    icon: 'localizacao',
    tint: 'mint',
  },
  {
    kind: 'return',
    label: 'Devolver / usar o item',
    shortLabel: 'Devolver ou usar',
    description: 'Ex.: devolver furadeira ao vizinho',
    icon: 'caixa-aberta',
    tint: 'peach',
  },
  {
    kind: 'expiry',
    label: 'Validade / vencimento',
    shortLabel: 'Validade',
    description: 'Remédios, documentos, alimentos',
    icon: 'bloco-de-notas',
    tint: 'yellow',
  },
];

export function reminderKindOption(kind: ReminderKind): ReminderKindOption {
  return REMINDER_KIND_OPTIONS.find((option) => option.kind === kind) ?? REMINDER_KIND_OPTIONS[0]!;
}
