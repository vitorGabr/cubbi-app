import { useFieldContext } from '@/shared/components/form/form-context';
import { Input, type InputProps } from '@/shared/components/ui/input';
import { firstFormError } from '@/shared/lib/form-errors';

type TextFieldProps = Omit<InputProps, 'value' | 'onChangeText' | 'errorMessage'> & {
  label?: string;
};

export function TextField({ label, onBlur, ...props }: TextFieldProps) {
  const field = useFieldContext<string>();
  const error = firstFormError(field.state.meta.errors);

  return (
    <Input
      errorMessage={error}
      label={label}
      value={field.state.value}
      onChangeText={field.handleChange}
      onBlur={(event) => {
        field.handleBlur();
        onBlur?.(event);
      }}
      {...props}
    />
  );
}
