import { useLocalSearchParams } from 'expo-router';

import { LocationPickerRoot } from '@/features/nodes/components/location-picker-root';
import type { LocationPickerParams } from '@/features/nodes/services/open-location-picker';

export default function LocationPickerScreen() {
  const params = useLocalSearchParams<LocationPickerParams>();

  return <LocationPickerRoot params={params} />;
}
