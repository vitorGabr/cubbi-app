import { PhotoCameraScreen } from '@/features/nodes/components/photos/photo-camera-screen';
import { ModalScreenProviders } from '@/shared/components/modal-screen-providers';

export default function PhotoCameraRoute() {
  return (
    <ModalScreenProviders>
      <PhotoCameraScreen />
    </ModalScreenProviders>
  );
}
