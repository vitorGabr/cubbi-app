import { Field } from 'panelui-native/components/field';
import { Switch } from 'panelui-native/components/switch';

import { useFieldContext } from '@/shared/components/form/form-context';

type SwitchFieldProps = {
  label: string;
  hint?: string;
};

export function SwitchField({ label, hint }: SwitchFieldProps) {
  const field = useFieldContext<boolean>();

  return (
    <Field className="rounded-lg border border-border-soft bg-card p-4" orientation="horizontal">
      <Field.Content>
        <Field.Title>{label}</Field.Title>
        {hint ? <Field.Description>{hint}</Field.Description> : null}
      </Field.Content>
      <Switch
        accessibilityHint={hint}
        accessibilityLabel={label}
        value={field.state.value}
        onValueChange={field.handleChange}
      />
    </Field>
  );
}
