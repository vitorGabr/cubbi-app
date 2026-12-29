import { useState } from 'react';
import { View, Text } from 'nitro-ui-renderer';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createCubbiAuth } from './session';
import { InputRow, Action } from './controls';

import { origin as apiOrigin } from '../.nitro/api.json';
const auth = apiOrigin ? createCubbiAuth(apiOrigin) : null;
const sessionKey = ['account'];

export function Account() {
  const client = useQueryClient();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const session = useQuery({
    queryKey: sessionKey,
    queryFn: () => auth?.getUser() ?? null,
    staleTime: 0,
  });
  const login = useMutation({
    mutationFn: async () => {
      if (!auth) return;
      if (session.data) {
        try {
          await auth.signOut();
        } finally {
          client.setQueryData(sessionKey, null);
          setSent(false);
          setCode('');
        }
      } else if (!sent) {
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Confira o e-mail.');
        await auth.requestCode(email);
        setSent(true);
      } else {
        if (!/^\d{6}$/.test(code.trim())) throw new Error('Digite os seis números.');
        client.setQueryData(sessionKey, await auth.verifyCode(email, code));
      }
    },
  });
  return (
    <View className="gap-5">
      <Text className="text-3xl font-bold text-foreground">Conta Cubbi</Text>
      <Text className="text-foreground-muted">
        O inventário de demonstração fica neste dispositivo, separado da sua conta.
      </Text>
      {!auth ? (
        <Text className="text-foreground">Login indisponível até configurar a API do Cubbi.</Text>
      ) : (
        <>
          {session.data ? (
            <Text className="text-foreground">{session.data.email}</Text>
          ) : sent ? (
            <InputRow
              key="code"
              label={'Código enviado para ' + email}
              value={code}
              change={setCode}
            />
          ) : (
            <InputRow key="email" label="E-mail" value={email} change={setEmail} />
          )}
          {login.isError && (
            <Text className="text-destructive-foreground">{login.error.message}</Text>
          )}
          <Action
            label={
              login.isPending
                ? 'Aguarde…'
                : session.data
                  ? 'Sair'
                  : sent
                    ? 'Entrar'
                    : 'Enviar código'
            }
            run={() => {
              if (!login.isPending && !session.isFetching) login.mutate();
            }}
          />
        </>
      )}
    </View>
  );
}
