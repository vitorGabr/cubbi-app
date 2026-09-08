import { useFormContext } from '@/shared/components/form/form-context';
import { Button } from '@/shared/components/ui/button';
import type { AppIconName } from '@/shared/components/ui/app-icon';

type SubmitButtonProps = {
  label: string;
  size?: 'md' | 'lg';
  icon?: AppIconName;

  disabled?: boolean;

  pending?: boolean;
};

export function SubmitButton({ label, size = 'lg', icon, disabled, pending }: SubmitButtonProps) {
  const form = useFormContext();

  return (
    <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
      {([canSubmit, isSubmitting]) => (
        <Button
          disabled={!canSubmit || disabled}
          icon={icon}
          label={label}
          pending={isSubmitting || pending}
          size={size}
          onPress={() => void form.handleSubmit()}
        />
      )}
    </form.Subscribe>
  );
}
