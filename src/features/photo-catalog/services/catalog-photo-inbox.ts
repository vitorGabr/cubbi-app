let pendingPhotoUri: string | undefined;

export function deliverCatalogPhoto(uri: string): void {
  pendingPhotoUri = uri;
}

export function takeCatalogPhoto(): string | undefined {
  const uri = pendingPhotoUri;
  pendingPhotoUri = undefined;
  return uri;
}
