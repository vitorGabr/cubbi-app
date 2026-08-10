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

/** O avatar não aceita AVIF, ao contrário das fotos de entry. */
export const avatarMimeTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type AvatarMimeType = (typeof avatarMimeTypes)[number];

/** Limite de `sizeBytes` aceito por `POST /me/avatar/uploads`. */
export const maxAvatarSizeBytes = 2 * 1024 * 1024;

export type AvatarUpload = {
  imageId: string;
  uploadUrl: string;
  method: 'PUT';
  headers: {
    'Content-Type': AvatarMimeType;
  };
  expiresAt: string;
};

export type LocalAvatarImage = {
  uri: string;
  mimeType?: string;
};
