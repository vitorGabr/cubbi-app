import { PhotoManagerScreen } from '@/features/nodes/components/photos/photo-manager-screen';
import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';

export default function PhotoManagerRoute() {
  return (
    <ModalScreenProviders>
      <PhotoManagerScreen />
    </ModalScreenProviders>
  );
}
