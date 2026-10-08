import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { contactKey, CUSTOM_CONTACT_KEY } from '@/features/loans/hooks/use-lend-form';
import type { LoanPerson } from '@/features/loans/types/loan.types';
import { firstNameOf } from '@/features/sharing/services/share-participants';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Avatar } from '@/shared/components/ui/avatar';
import { Input } from '@/shared/components/ui/input';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { cn } from '@/shared/lib/cn';

type LendContactPickerProps = {
  contacts: readonly LoanPerson[];
  selectedKey: string | null;
  customName: string;
  onSelect: (key: string) => void;
  onCustomName: (name: string) => void;
};

export function LendContactPicker({
  contacts,
  selectedKey,
  customName,
  onSelect,
  onCustomName,
}: LendContactPickerProps) {
  const { t } = useTranslation('loans');
  const customSelected = selectedKey === CUSTOM_CONTACT_KEY;

  return (
    <View className="gap-2.5">
      <SectionTitle title={t('lend.forWhom')} variant="overline" />
      <ScrollView
        contentContainerClassName="gap-3 py-1"
        horizontal
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}>
        {contacts.map((person) => {
          const key = contactKey(person);

          return (
            <ContactChip
              key={key}
              label={firstNameOf(person.name)}
              selected={selectedKey === key}
              onPress={() => onSelect(key)}>
              <Avatar imageUri={person.image} name={person.name} />
            </ContactChip>
          );
        })}
        <ContactChip
          label={t('lend.contact')}
          selected={customSelected}
          onPress={() => onSelect(CUSTOM_CONTACT_KEY)}>
          <View className="h-[54px] w-[54px] items-center justify-center rounded-full border-[1.5px] border-dashed border-border-strong bg-card">
            <AppIcon colorClassName="accent-primary" name="add" size={22} />
          </View>
        </ContactChip>
      </ScrollView>
      {customSelected ? (
        <Input
          autoCapitalize="words"
          autoFocus
          label={t('lend.contactLabel')}
          placeholder={t('lend.contactPlaceholder')}
          returnKeyType="done"
          value={customName}
          onChangeText={onCustomName}
        />
      ) : null}
    </View>
  );
}

type ContactChipProps = {
  label: string;
  selected: boolean;
  children: ReactNode;
  onPress: () => void;
};

function ContactChip({ label, selected, children, onPress }: ContactChipProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className="w-16 items-center gap-1.5 active:opacity-70"
      onPress={onPress}>
      <View
        className={cn(
          'rounded-full border-2 p-0.5',
          selected ? 'border-primary' : 'border-transparent',
        )}>
        {children}
      </View>
      <Text
        className={cn(
          'text-footnote',
          selected ? 'font-sans-bold text-foreground' : 'font-sans-medium text-muted-foreground',
        )}
        numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
