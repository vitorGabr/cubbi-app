import {
  DateEditor,
  type DateShortcutOrigin,
} from '@/features/properties/components/editors/date-editor';
import { DimensionsEditor } from '@/features/properties/components/editors/dimensions-editor';
import { ListEditor } from '@/features/properties/components/editors/list-editor';
import { QuantityEditor } from '@/features/properties/components/editors/quantity-editor';
import {
  BooleanEditor,
  ConditionEditor,
  MoneyEditor,
  NumberEditor,
  TextEditor,
  WeightEditor,
} from '@/features/properties/components/editors/simple-editors';
import type { PropertyKind, PropertyValue } from '@/features/properties/types/property.types';

const DATE_CAPTIONS: Partial<Record<PropertyKind, string>> = {
  'purchase-date': 'Comprado em',
  warranty: 'Válida até',
  expiry: 'Vence em',
};

type PropertyValueEditorProps = {
  kind: PropertyKind;
  value: PropertyValue;
  placeholder: string;
  warrantyOrigin: DateShortcutOrigin;
  onChange: (value: PropertyValue) => void;
};

export function PropertyValueEditor({
  kind,
  value,
  placeholder,
  warrantyOrigin,
  onChange,
}: PropertyValueEditorProps) {
  switch (value.type) {
    case 'quantity':
      return <QuantityEditor value={value} onChange={onChange} />;
    case 'dimensions':
      return <DimensionsEditor value={value} onChange={onChange} />;
    case 'weight':
      return <WeightEditor value={value} onChange={onChange} />;
    case 'money':
      return <MoneyEditor value={value} onChange={onChange} />;
    case 'number':
      return <NumberEditor value={value} onChange={onChange} />;
    case 'text':
      return <TextEditor placeholder={placeholder} value={value} onChange={onChange} />;
    case 'date':
      return (
        <DateEditor
          caption={DATE_CAPTIONS[kind] ?? 'Data'}
          shortcutsFrom={kind === 'warranty' ? warrantyOrigin : undefined}
          value={value}
          onChange={onChange}
        />
      );
    case 'condition':
      return <ConditionEditor value={value} onChange={onChange} />;
    case 'boolean':
      return <BooleanEditor value={value} onChange={onChange} />;
    case 'list':
      return <ListEditor value={value} onChange={onChange} />;
  }
}
