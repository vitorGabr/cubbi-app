import type { ReminderKind } from '@/features/reminders/types/reminder.types';
import type { Icon3DName } from '@/shared/components/ui/icon-3d/icon-3d.catalog';

export type ReminderKindOption = {
  kind: ReminderKind;
  label: string;
  description: string;
  icon: Icon3DName;
};

/** As três opções do bloco "PARA QUE?" do sheet de lembrete, na ordem do design. */
export const REMINDER_KIND_OPTIONS: ReminderKindOption[] = [
  {
    kind: 'confirm',
    label: 'Confirmar que ainda tá aqui',
    description: 'Evita que o cadastro fique desatualizado',
    icon: 'localizacao',
  },
  {
    kind: 'return',
    label: 'Devolver / usar o item',
    description: 'Ex.: devolver furadeira ao vizinho',
    icon: 'caixa-aberta',
  },
  {
    kind: 'expiry',
    label: 'Validade / vencimento',
    description: 'Remédios, documentos, alimentos',
    icon: 'bloco-de-notas',
  },
];

export function reminderKindOption(kind: ReminderKind): ReminderKindOption {
  return REMINDER_KIND_OPTIONS.find((option) => option.kind === kind) ?? REMINDER_KIND_OPTIONS[0]!;
}
