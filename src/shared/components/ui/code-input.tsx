import { useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

type CodeInputProps = {
  value: string;
  length: number;
  onChangeText: (value: string) => void;
  onComplete?: (value: string) => void;
  accessibilityLabel: string;
  autoFocus?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
};

export function digitsOnly(value: string, length: number): string {
  return value.replaceAll(/\D/g, '').slice(0, length);
}

export function CodeInput({
  value,
  length,
  onChangeText,
  onComplete,
  accessibilityLabel,
  autoFocus = false,
  disabled = false,
  invalid = false,
  className,
}: CodeInputProps) {
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, length - 1);

  function change(text: string): void {
    const next = digitsOnly(text, length);
    onChangeText(next);
    if (next.length === length && next !== value) {
      onComplete?.(next);
    }
  }

  return (
    <Pressable
      accessible={false}
      className={cn('flex-row gap-2.5', disabled && 'opacity-60', className)}
      onPress={() => inputRef.current?.focus()}>
      {Array.from({ length }, (_, index) => {
        const isActive = focused && index === activeIndex;
        return (
          <View
            key={index}
            className={cn(
              'h-15 flex-1 items-center justify-center rounded-md border-[1.5px] border-transparent bg-input',
              isActive && 'border-primary bg-card',
              invalid && 'border-destructive',
            )}>
            {value[index] ? (
              <Text className="font-sans-extrabold text-[26px] text-foreground">
                {value[index]}
              </Text>
            ) : isActive ? (
              <View className="h-6.5 w-0.5 bg-primary" />
            ) : null}
          </View>
        );
      })}
      <TextInput
        accessibilityLabel={accessibilityLabel}
        autoComplete="one-time-code"
        autoFocus={autoFocus}
        caretHidden
        className="absolute inset-0 opacity-0"
        editable={!disabled}
        inputMode="numeric"
        keyboardType="number-pad"
        maxLength={length}
        ref={inputRef}
        textContentType="oneTimeCode"
        value={value}
        onBlur={() => setFocused(false)}
        onChangeText={change}
        onFocus={() => setFocused(true)}
      />
    </Pressable>
  );
}
