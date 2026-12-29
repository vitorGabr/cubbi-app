import { useMemo, type ReactNode } from 'react';
import { View, Text, TextInput, TapGestureRecognizer } from 'nitro-ui-renderer';
export function Tap({ children, onTap }: { children: ReactNode; onTap: () => void }) {
  const gestures = useMemo(() => {
    const tap = new TapGestureRecognizer();
    tap.onTap = onTap;
    return [tap];
  }, [onTap]);
  return <View gestureRecognizers={gestures}>{children}</View>;
}

export function Action({ label, run }: { label: string; run: () => void }) {
  return (
    <Tap onTap={run}>
      <View className="rounded-xl bg-primary px-5 py-4 items-center">
        <Text className="text-base font-bold text-primary-foreground">{label}</Text>
      </View>
    </Tap>
  );
}

export function InputRow({
  label,
  value,
  change,
}: {
  label: string;
  value: string;
  change: (next: string) => void;
}) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-foreground-muted">{label}</Text>
      <TextInput
        className="h-14 rounded-xl bg-secondary px-4 text-foreground"
        defaultValue={value}
        onTextChanged={({ text }) => change(text)}
      />
    </View>
  );
}
