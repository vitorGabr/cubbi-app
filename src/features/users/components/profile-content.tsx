import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import type { ProfileState } from '@/features/users/hooks/use-profile';
import { FormError } from '@/shared/components/form';
import { Avatar } from '@/shared/components/ui/avatar';
import { Badge } from '@/shared/components/ui/badge';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { Input } from '@/shared/components/ui/input';
import { ListGroup, ListRow } from '@/shared/components/ui/list-row';
import { SectionTitle } from '@/shared/components/ui/section-title';

export function ProfileContent({
  confirmSignOut,
  currentName,
  email,
  emailVerified,
  image,
  isPro,
  memberSince,
  nameError,
  planLine,
  save,
  serverError,
  setName,
}: ProfileState) {
  return (
    <ScrollView
      contentContainerClassName="gap-5 pb-8"
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View className="items-center gap-2 pt-4">
        <Avatar imageUri={image} name={currentName || 'Usuário'} size="xl" />
      </View>

      <View className="gap-3">
        <Input
          autoComplete="name"
          className="border-border-soft bg-card"
          errorMessage={nameError}
          icon="person"
          label="Nome"
          placeholder="Como podemos chamar você?"
          returnKeyType="done"
          value={currentName}
          onChangeText={setName}
          onSubmitEditing={save}
        />
        <Input
          className="border-border-soft bg-card"
          editable={false}
          icon="email"
          label="E-mail"
          trailing={
            emailVerified ? (
              <Badge className="self-center" label="Verificado" variant="accent" />
            ) : undefined
          }
          value={email}
        />
        <FormError message={serverError} />
      </View>

      <View className="gap-2">
        <SectionTitle title="Plano" variant="overline" />
        <Card
          accessibilityLabel="Abrir assinatura"
          className="flex-row items-center gap-3 px-3.5 py-3"
          variant="outlined"
          onPress={() => router.push('/subscription')}>
          <Icon3D name="caixa-aberta" size={40} />
          <View className="min-w-0 flex-1">
            <Text className="font-sans-bold text-subhead text-foreground">
              {isPro ? 'Premium' : 'Plano gratuito'}
            </Text>
            <Text
              className="mt-0.5 font-sans text-footnote text-muted-foreground"
              numberOfLines={1}>
              {[planLine, memberSince ? `membro desde ${memberSince}` : '']
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          {!isPro ? (
            <View className="rounded-xs bg-primary px-3 py-1.5">
              <Text className="font-sans-bold text-footnote text-primary-foreground">Premium</Text>
            </View>
          ) : null}
        </Card>
      </View>

      <View className="gap-2">
        <SectionTitle title="Conta" variant="overline" />
        <ListGroup>
          <ListRow chevron={false} icon="logout" title="Sair da conta" onPress={confirmSignOut} />
        </ListGroup>
      </View>

      <Pressable
        accessibilityRole="button"
        className="items-center py-3"
        onPress={() => router.push('/profile/delete-account')}>
        <Text className="font-sans-semibold text-sm text-destructive">Excluir minha conta</Text>
      </Pressable>
    </ScrollView>
  );
}
