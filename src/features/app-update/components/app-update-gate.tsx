import { AppUpdateModal } from '@/features/app-update/components/app-update-modal';
import { useAppUpdateCheck } from '@/features/app-update/hooks/use-app-update-check';

export function AppUpdateGate() {
  const { update, openStore, dismiss } = useAppUpdateCheck();

  return <AppUpdateModal update={update} onDismiss={dismiss} onUpdate={openStore} />;
}
