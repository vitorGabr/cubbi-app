import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { signOut } from '@/features/auth/services/apis';
import { useInventoriesQuery } from '@/features/inventories/hooks/use-inventories-query';
import { ProfileAvatar } from '@/features/users/components/profile-avatar';
import { useMeQuery } from '@/features/users/hooks/use-me-query';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Screen } from '@/shared/components/ui/screen';
import { colors } from '@/shared/design/theme';
import { getApiErrorMessage } from '@/shared/services/api-error';

export default function SettingsScreen() {
  const { session, refreshSession } = useAuthSession();
  const queryClient = useQueryClient();
  const inventoriesQuery = useInventoriesQuery();
  // `GET /me` é a fonte do avatar; a sessão do better-auth cobre o intervalo
  // até a primeira resposta chegar.
  const meQuery = useMeQuery();
  // O Better Auth atualiza o nome na sessão; `/me` continua sendo a fonte da
  // imagem assinada e pode permanecer em cache depois da edição.
  const name = session?.user.name || meQuery.data?.name || 'Usuário';
  const email = meQuery.data?.email ?? session?.user.email;
  const inventoryCount = inventoriesQuery.data?.length ?? 0;

  function confirmSignOut(): void {
    Alert.alert('Sair da conta?', 'Você poderá entrar novamente a qualquer momento.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () => {
          void signOut()
            .then(async () => {
              queryClient.clear();
              await refreshSession();
            })
            .catch((error: unknown) =>
              Alert.alert(
                'Não foi possível sair',
                error instanceof Error ? error.message : getApiErrorMessage(error),
              ),
            );
        },
      },
    ]);
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'left', 'right']}>
      <ScrollView contentContainerClassName="grow gap-5 px-6 pb-8 pt-7">
        <View className="items-center gap-3">
          <ProfileAvatar imageUrl={meQuery.data?.image ?? null} name={name} />
          <View className="items-center">
            <Text className="font-sans-extrabold text-[22px] text-foreground">{name}</Text>
            <Text className="mt-0.5 font-sans text-sm text-muted-foreground-2">{email}</Text>
          </View>
        </View>

        <View className="flex-row gap-3">
          <StatCard
            label={inventoryCount === 1 ? 'inventário' : 'inventários'}
            value={inventoryCount}
          />
          <StatCard label="sessão" value="Ativa" />
          <StatCard label="conexão" value="Segura" />
        </View>

        <View className="overflow-hidden rounded-xl border border-border-soft bg-white">
          <ProfileRow
            icon="edit"
            subtitle="altere o nome exibido no aplicativo"
            title="Editar perfil"
            onPress={() => router.push('/profile/edit')}
          />
          <RowDivider />
          <ProfileRow
            icon="flash"
            subtitle="gerencie seu plano e suas compras"
            title="Assinatura"
            onPress={() => router.push('/subscription')}
          />
          <RowDivider />
          <ProfileRow
            icon="lock"
            subtitle="atualize sua senha de acesso"
            title="Trocar senha"
            onPress={() => router.push('/profile/change-password')}
          />
        </View>

        <View className="overflow-hidden rounded-xl border border-border-soft bg-white">
          <ProfileRow
            icon="home"
            subtitle="Casas e espaços organizados"
            title="Meus inventários"
            onPress={() => router.push('/inventories')}
          />
          <RowDivider />
          <ProfileRow
            icon="delete"
            subtitle="restaure o que você excluiu"
            title="Lixeira"
            onPress={() => router.push('/trash')}
          />
          <RowDivider />
          <ProfileRow
            icon="bell"
            subtitle="confirmar itens antigos a cada 30 dias"
            title="Lembretes"
            onPress={() =>
              Alert.alert('Lembretes', 'Os lembretes chegam assim que a API der suporte.')
            }
          />
          <RowDivider />
          <ProfileRow
            icon="share"
            subtitle="convide quem mora com você"
            title="Compartilhar casa"
            onPress={() => Alert.alert('Compartilhar casa', 'O compartilhamento está a caminho.')}
          />
        </View>

        <View className="overflow-hidden rounded-xl border border-border-soft bg-white">
          <ProfileRow
            icon="settings"
            neutral
            title="Preferências"
            onPress={() =>
              Alert.alert(
                'Preferências',
                'Novas preferências serão adicionadas conforme a API evoluir.',
              )
            }
          />
          <RowDivider />
          <ProfileRow danger icon="logout" title="Sair da conta" onPress={confirmSignOut} />
        </View>
      </ScrollView>
    </Screen>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <View className="flex-1 items-center gap-0.5 rounded-lg border border-border-soft bg-white py-4">
      <Text className="font-sans-extrabold text-[22px] text-primary">{value}</Text>
      <Text className="font-sans-semibold text-xs text-muted-foreground-2">{label}</Text>
    </View>
  );
}

function RowDivider() {
  return <View className="mx-4 h-px bg-border-soft" />;
}

type ProfileRowProps = {
  icon: AppIconName;
  title: string;
  subtitle?: string;
  danger?: boolean;
  neutral?: boolean;
  onPress: () => void;
};

function ProfileRow({ icon, title, subtitle, danger, neutral, onPress }: ProfileRowProps) {
  const iconColor = danger
    ? colors.destructive
    : neutral
      ? colors.mutedForeground
      : colors.accentForeground;
  const tileClass = danger ? 'bg-destructive-muted' : neutral ? 'bg-muted' : 'bg-accent';

  return (
    <Pressable
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 p-4 active:bg-background"
      onPress={onPress}>
      <View className={`h-10 w-10 items-center justify-center rounded-sm ${tileClass}`}>
        <AppIcon color={iconColor} name={icon} size={20} />
      </View>
      <View className="min-w-0 flex-1">
        <Text
          className={`font-sans-bold text-[15px] ${danger ? 'text-destructive' : 'text-foreground'}`}
          numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="mt-0.5 font-sans text-xs text-muted-foreground-3" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {!danger && <AppIcon color={colors.borderStrong} name="chevron-right" size={16} />}
    </Pressable>
  );
}
