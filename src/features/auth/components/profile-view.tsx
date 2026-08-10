import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { useAuthSession } from '@/features/auth/hooks/use-auth-session';
import { signOut } from '@/features/auth/services/auth.service';
import { useInventoriesQuery } from '@/features/inventories/hooks/use-inventories-query';
import { AppIcon, type AppIconName } from '@/shared/components/ui/app-icon';
import { Screen } from '@/shared/components/ui/screen';
import { colors, shadows } from '@/shared/design/theme';
import { getApiErrorMessage } from '@/shared/services/api-error';

export function ProfileView() {
  const { session, refreshSession } = useAuthSession();
  const queryClient = useQueryClient();
  const inventoriesQuery = useInventoriesQuery();
  const name = session?.user.name || 'Usuário';
  const initial = name.trim().charAt(0).toUpperCase() || '?';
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
          <View>
            <View
              className="h-24 w-24 items-center justify-center rounded-full border-[3px] border-white bg-brand-soft"
              style={{ boxShadow: shadows.float }}>
              <Text className="font-jakarta-extrabold text-[34px] text-brand-strong">
                {initial}
              </Text>
            </View>
            <View className="absolute -bottom-0.5 -right-0.5 h-8 w-8 items-center justify-center rounded-full border-[3px] border-canvas bg-brand">
              <AppIcon color={colors.surface} name="edit" size={14} strokeWidth={2.2} />
            </View>
          </View>
          <View className="items-center">
            <Text className="font-jakarta-extrabold text-[22px] text-ink">{name}</Text>
            <Text className="mt-0.5 font-jakarta text-sm text-muted">{session?.user.email}</Text>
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

        <View className="overflow-hidden rounded-tile border border-line-soft bg-white">
          <ProfileRow
            icon="home"
            subtitle="Casas e espaços organizados"
            title="Meus inventários"
            onPress={() => router.push('/inventories')}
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

        <View className="overflow-hidden rounded-tile border border-line-soft bg-white">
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
    <View className="flex-1 items-center gap-0.5 rounded-card border border-line-soft bg-white py-4">
      <Text className="font-jakarta-extrabold text-[22px] text-brand">{value}</Text>
      <Text className="font-jakarta-semibold text-xs text-muted">{label}</Text>
    </View>
  );
}

function RowDivider() {
  return <View className="mx-4 h-px bg-line-soft" />;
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
  const iconColor = danger ? colors.danger : neutral ? colors.label : colors.brandStrong;
  const tileClass = danger ? 'bg-danger-soft' : neutral ? 'bg-surface-muted' : 'bg-brand-soft';

  return (
    <Pressable
      accessibilityRole="button"
      className="flex-row items-center gap-3.5 p-4 active:bg-canvas"
      onPress={onPress}>
      <View className={`h-10 w-10 items-center justify-center rounded-icon ${tileClass}`}>
        <AppIcon color={iconColor} name={icon} size={20} />
      </View>
      <View className="min-w-0 flex-1">
        <Text
          className={`font-jakarta-bold text-[15px] ${danger ? 'text-danger' : 'text-ink'}`}
          numberOfLines={1}>
          {title}
        </Text>
        {subtitle && (
          <Text className="mt-0.5 font-jakarta text-xs text-subtle" numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {!danger && <AppIcon color={colors.lineStrong} name="chevron-right" size={16} />}
    </Pressable>
  );
}
