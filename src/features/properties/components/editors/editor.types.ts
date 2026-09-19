import type {
  PropertyValueOf,
  PropertyValueType,
} from '@/features/properties/types/property.types';

export type ValueEditorProps<Type extends PropertyValueType> = {
  value: PropertyValueOf<Type>;
  onChange: (value: PropertyValueOf<Type>) => void;
};
