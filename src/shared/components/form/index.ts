import { createFormHook } from '@tanstack/react-form';

import { ChipSelectField } from '@/shared/components/form/chip-select-field';
import { fieldContext, formContext } from '@/shared/components/form/form-context';
import { PasswordField } from '@/shared/components/form/password-field';
import { SubmitButton } from '@/shared/components/form/submit-button';
import { SwitchField } from '@/shared/components/form/switch-field';
import { TextField } from '@/shared/components/form/text-field';

export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField,
    PasswordField,
    SwitchField,
    ChipSelectField,
  },
  formComponents: {
    SubmitButton,
  },
});

export { FormError } from '@/shared/components/form/form-error';
export { useFieldContext, useFormContext } from '@/shared/components/form/form-context';
export type { ChipSelectOption } from '@/shared/components/form/chip-select-field';
