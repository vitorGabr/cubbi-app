import { AppUpdateModal } from '@/features/app-update/components/app-update-modal';
import { useAppUpdateCheck } from '@/features/app-update/hooks/use-app-update-check';

/**
 * Monta o aviso de atualização no root do app. Não renderiza nada enquanto a
 * flag do PostHog não indicar uma versão mais nova que a instalada.
 */
export function AppUpdateGate() {
  const { update, openStore, dismiss } = useAppUpdateCheck();

  return <AppUpdateModal update={update} onDismiss={dismiss} onUpdate={openStore} />;
}
