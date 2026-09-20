export type PropertyKind =
  | 'quantity'
  | 'dimensions'
  | 'weight'
  | 'price'
  | 'brand'
  | 'model'
  | 'purchase-date'
  | 'warranty'
  | 'expiry'
  | 'color'
  | 'condition'
  | 'custom';

export type DimensionUnit = 'mm' | 'cm' | 'm';
export type WeightUnit = 'g' | 'kg';
export type ItemCondition = 'new' | 'excellent' | 'good' | 'used' | 'damaged';

export type PropertyValue =
  | { type: 'quantity'; amount: number; unit: string }
  | {
      type: 'dimensions';
      width: number | null;
      height: number | null;
      depth: number | null;
      unit: DimensionUnit;
    }
  | { type: 'weight'; amount: number; unit: WeightUnit }
  | { type: 'money'; amountCents: number }
  | { type: 'text'; text: string }
  | { type: 'number'; number: number }
  | { type: 'date'; date: string }
  | { type: 'boolean'; checked: boolean }
  | { type: 'condition'; condition: ItemCondition }
  | { type: 'list'; options: string[]; selected: string | null };

export type PropertyValueType = PropertyValue['type'];

export type PropertyValueOf<Type extends PropertyValueType> = Extract<
  PropertyValue,
  { type: Type }
>;

export type PropertyDraft = {
  kind: PropertyKind;
  label?: string;
  value: PropertyValue;
};

export type NodeProperty = Omit<PropertyDraft, 'label'> & {
  id: string;
  nodeId: string;
  label: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PropertyInput = Pick<PropertyDraft, 'label' | 'value'>;
