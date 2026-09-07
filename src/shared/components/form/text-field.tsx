import { Input, type InputProps } from 'panelui-native/components/input';

import { useFieldContext } from '@/shared/components/form/form-context';
import { cn } from '@/shared/lib/cn';
import { firstFormError } from '@/shared/lib/form-errors';

type TextFieldProps = Omit<
  InputProps,
  'value' | 'onChangeText' | 'label' | 'description' | 'errorMessage'
> & {
  label: string;
  hint?: string;
};

const singleLineText = { includeFontPadding: false, textAlignVertical: 'center' } as const;
const multilineText = { includeFontPadding: false } as const;

export function TextField({ label, hint, className, onBlur, ...props }: TextFieldProps) {
  const field = useFieldContext<string>();
  const error = firstFormError(field.state.meta.errors);

  return (
    <Input
      description={hint}
      errorMessage={error}
      label={label}
      size="lg"
      value={field.state.value}
      className={cn('bg-card', className)}
      style={props.multiline ? multilineText : singleLineText}
      onChangeText={field.setValue}
      onBlur={(event) => {
        field.handleBlur();
        onBlur?.(event);
      }}
      {...props}
    />
  );
}
