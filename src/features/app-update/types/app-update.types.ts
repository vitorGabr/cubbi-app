export type AppVersionPlatform = {
  latestVersion: string;
  storeUrl: string;
  // Ausente significa atualização opcional; título e mensagem usam os padrões do app.
  required?: boolean;
  title?: string;
  message?: string;
};

// Omitir um bloco desativa o aviso naquela plataforma; {} desativa para ambas.
export type AppVersionResponse = {
  android?: AppVersionPlatform;
  ios?: AppVersionPlatform;
};
