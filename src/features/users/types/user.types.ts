export type User = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  /** URL assinada do avatar; `null` quando o usuário não tem foto. */
  image: string | null;
  createdAt: string;
  updatedAt: string;
};
