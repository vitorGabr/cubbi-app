import { SubscriptionScreen } from '@/features/subscriptions/components/subscription-screen';
import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';

export default function SubscriptionRoute() {
  return (
    <ModalScreenProviders>
      <SubscriptionScreen />
    </ModalScreenProviders>
  );
}
