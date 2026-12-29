import { InputRow, Action, Tap } from './controls';
import { useState } from 'react';
import { View, Text, ScrollView, ScrollViewContent, useSafeAreaInsets } from 'nitro-ui-renderer';
import { QueryClient, QueryClientProvider, useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from '@tanstack/react-form';
import { readItems, saveItem, searchItems, type Item } from './inventory';
import { store } from './storage';
import { Account } from './Account';

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity } },
});
const inventory = ['demo', 'items'];
const empty: Item = { id: 0, name: '', location: '', borrowedBy: '' };

function Editor({ item, close }: { item: Item; close: () => void }) {
  const save = useMutation({
    mutationFn: async (draft: Item) => saveItem(store, draft),
    onSuccess: (next) => {
      client.setQueryData(inventory, next);
      close();
    },
  });
  const form = useForm({ defaultValues: item, onSubmit: ({ value }) => save.mutate(value) });
  return (
    <View className="gap-5">
      <Text className="text-3xl font-bold text-foreground">
        {item.id ? 'Editar item' : 'Novo item'}
      </Text>
      {(
        [
          ['name', 'Nome'],
          ['location', 'Local / recipiente'],
          ['borrowedBy', 'Com quem está? Deixe vazio se estiver em casa.'],
        ] as const
      ).map(([name, label]) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <InputRow label={label} value={field.state.value} change={field.handleChange} />
          )}
        </form.Field>
      ))}
      {save.isError && <Text className="text-destructive-foreground">{save.error.message}</Text>}
      <Action
        label="Salvar item"
        run={() => {
          if (!save.isPending) void form.handleSubmit();
        }}
      />
    </View>
  );
}

function Home({ edit }: { edit: (item: Item) => void }) {
  const [filter, setFilter] = useState('');
  const {
    data = [],
    isError,
    isPending,
  } = useQuery({ queryKey: inventory, queryFn: () => readItems(store) });
  const matches = searchItems(data, filter);
  if (isError)
    return (
      <Text className="text-destructive-foreground">
        Não foi possível ler o inventário. Os dados foram preservados.
      </Text>
    );
  if (isPending) return <Text className="text-foreground">Carregando…</Text>;
  return (
    <View className="gap-5">
      <View className="gap-2 rounded-panel bg-primary p-5">
        <Text className="text-sm font-semibold text-primary-foreground">
          MINHA CASA / DEMO LOCAL
        </Text>
        <Text className="text-4xl font-bold text-primary-foreground">{data.length + ' itens'}</Text>
        <Text className="text-base text-primary-foreground">
          {'Empréstimos ativos: ' + data.filter((item) => item.borrowedBy).length}
        </Text>
      </View>
      <InputRow label="Buscar por item, local ou pessoa" value={filter} change={setFilter} />
      <View className="gap-3">
        {matches.map((item) => (
          <Tap key={item.id} onTap={() => edit(item)}>
            <View className="gap-2 rounded-xl bg-inset p-4">
              <Text className="text-lg font-bold text-foreground">{item.name}</Text>
              <Text className="text-sm text-foreground-muted">{item.location}</Text>
              {item.borrowedBy !== '' && (
                <Text className="text-sm font-semibold text-accent-foreground">
                  {'Com ' + item.borrowedBy}
                </Text>
              )}
            </View>
          </Tap>
        ))}
        {matches.length === 0 && (
          <Text className="text-foreground-muted">Nenhum item encontrado.</Text>
        )}
      </View>
      <Action label="+ Adicionar item" run={() => edit(empty)} />
    </View>
  );
}

function Screen() {
  const [page, setPage] = useState<Item | 'home' | 'account'>('home');
  const close = () => setPage('home');
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 bg-background"
      layout={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <View className="flex-row items-center justify-between px-5 py-4">
        <Text className="text-3xl font-bold text-accent-foreground">Cubbi</Text>
        <Tap onTap={page === 'home' ? () => setPage('account') : close}>
          <View className="rounded-full bg-accent px-4 py-3">
            <Text className="font-bold text-accent-foreground">
              {page === 'home' ? 'Conta' : 'Voltar'}
            </Text>
          </View>
        </Tap>
      </View>
      <ScrollView key={typeof page === 'string' ? page : 'editor'}>
        <ScrollViewContent className="px-5 pb-10">
          {page === 'home' ? (
            <Home edit={setPage} />
          ) : page === 'account' ? (
            <Account />
          ) : (
            <Editor item={page} close={close} />
          )}
        </ScrollViewContent>
      </ScrollView>
    </View>
  );
}

export function App() {
  return (
    <QueryClientProvider client={client}>
      <Screen />
    </QueryClientProvider>
  );
}
