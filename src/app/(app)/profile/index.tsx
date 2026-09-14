import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import * as v from 'valibot';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { registeredPushDevice } from '@/features/reminders/services/registered-push-device';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import { useUpdateUserMutation } from '@/features/auth/hooks/use-update-user-mutation';
import { updateUserSchema } from '@/features/auth/schemas/auth.schema';
import {
  formatUsageLimit,
  isUnlimited,
} from '@/features/subscriptions/services/subscription-summary';
import { usePlanAccess } from '@/features/subscriptions/hooks/use-plan-access';
import { useSubscriptionQuery } from '@/features/subscriptions/hooks/use-subscription-query';
import { useMeQuery } from '@/features/users/hooks/use-me-query';
import { FormError } from '@/shared/components/form';
import { Avatar } from '@/shared/components/ui/avatar';
import { Badge } from '@/shared/components/ui/badge';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { Input } from '@/shared/components/ui/input';
import { ListDivider, ListGroup, ListRow } from '@/shared/components/ui/list-row';
import { Screen } from '@/shared/components/ui/screen';
import { ScreenHeader } from '@/shared/components/ui/screen-header';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { formatMemberSince } from '@/shared/lib/date';

export default function ProfileScreen() {
  const profile = useProfile();

  return (
    <Screen background="inset" edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader
          icon="back"
          right={
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !profile.hasChanges }}
              disabled={!profile.hasChanges || profile.updateMutation.isPending}
              hitSlop={8}
              onPress={() => void profile.save()}>
              <Text
                className={`font-sans-semibold text-[15px] ${profile.hasChanges ? 'text-primary' : 'text-muted-foreground-3'}`}>
                {profile.updateMutation.isPending ? 'Salvando…' : 'Salvar'}
              </Text>
            </Pressable>
          }
          title="Perfil"
          variant="modal"
        />
        <ProfileContent {...profile} />
      </KeyboardAvoidingView>
    </Screen>
  );
}

function useProfile() {
  const { session } = useAuthSession();
  const meQuery = useMeQuery();
  const subscriptionQuery = useSubscriptionQuery();
  const planAccess = usePlanAccess();
  const updateMutation = useUpdateUserMutation();
  const confirmSignOut = useSignOut(async () => {
    if (session) await registeredPushDevice.remove(session.user.id);
  });

  const savedName = session?.user.name || meQuery.data?.name || '';
  const [name, setName] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string>();
  const [serverError, setServerError] = useState<string>();
  const currentName = name ?? savedName;
  const hasChanges = currentName.trim() !== savedName.trim();
  const email = meQuery.data?.email ?? session?.user.email ?? '';
  const subscription = subscriptionQuery.data;
  const isPro = planAccess.isPremium;

  async function save(): Promise<void> {
    setNameError(undefined);
    setServerError(undefined);
    const parsed = v.safeParse(updateUserSchema, { name: currentName });
    if (!parsed.success) {
      setNameError(parsed.issues[0]?.message ?? 'Informe seu nome.');
      return;
    }
    try {
      await updateMutation.mutateAsync(parsed.output);
      setName(null);
      Alert.alert('Perfil atualizado', 'Seu nome foi salvo.');
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Não foi possível salvar.');
    }
  }

  const planLine = subscription
    ? isPro
      ? `${subscription.usage.nodes} itens`
      : isUnlimited(subscription.limits.nodes)
        ? `${subscription.usage.nodes} itens`
        : `${subscription.usage.nodes} de ${formatUsageLimit(subscription.limits.nodes)} itens`
    : '';
  const memberSince = meQuery.data ? formatMemberSince(meQuery.data.createdAt) : '';

  return {
    confirmSignOut,
    currentName,
    email,
    hasChanges,
    isPro,
    memberSince,
    meQuery,
    nameError,
    planLine,
    save,
    serverError,
    setName,
    subscription,
    updateMutation,
  };
}

type ProfileContentProps = ReturnType<typeof useProfile>;

function ProfileContent({
  confirmSignOut,
  currentName,
  email,
  isPro,
  memberSince,
  meQuery,
  nameError,
  planLine,
  save,
  serverError,
  setName,
}: ProfileContentProps) {
  return (
    <ScrollView
      contentContainerClassName="gap-5 pb-8"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View className="items-center gap-2 pt-4">
        <Avatar imageUri={meQuery.data?.image} name={currentName || 'Usuário'} size="xl" />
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
          onSubmitEditing={() => void save()}
        />
        <Input
          className="border-border-soft bg-card"
          editable={false}
          icon="email"
          label="E-mail"
          trailing={
            meQuery.data?.emailVerified ? <Badge label="Verificado" variant="accent" /> : undefined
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
            <Text className="font-sans-bold text-[15px] text-foreground">
              {isPro ? 'Premium' : 'Plano gratuito'}
            </Text>
            <Text className="mt-0.5 font-sans text-[13px] text-muted-foreground" numberOfLines={1}>
              {[planLine, memberSince ? `membro desde ${memberSince}` : '']
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          {!isPro ? (
            <View className="rounded-xs bg-primary px-3 py-1.5">
              <Text className="font-sans-bold text-[13px] text-primary-foreground">Premium</Text>
            </View>
          ) : null}
        </Card>
      </View>

      <View className="gap-2">
        <SectionTitle title="Conta" variant="overline" />
        <ListGroup>
          <ListRow
            icon="lock"
            title="Alterar senha"
            onPress={() => router.push('/profile/change-password')}
          />
          <ListDivider />
          <ListRow chevron={false} icon="logout" title="Sair da conta" onPress={confirmSignOut} />
        </ListGroup>
      </View>

      <Pressable
        accessibilityRole="button"
        className="items-center py-3"
        onPress={() => router.push('/profile/delete-account')}>
        <Text className="font-sans-semibold text-[14px] text-destructive">Excluir minha conta</Text>
      </Pressable>
    </ScrollView>
  );
}
