import { View } from 'react-native';

import { FormError } from '@/shared/components/form/form-error';
import { Spinner } from '@/shared/components/ui/spinner';
import { getApiErrorMessage } from '@/shared/services/api-error';

type SheetPlaceholderProps = {
  error?: unknown;
};

export function SheetPlaceholder({ error }: SheetPlaceholderProps) {
  return (
    <View className="flex-1 items-center justify-center">
      {error ? <FormError message={getApiErrorMessage(error)} /> : <Spinner />}
    </View>
  );
}
