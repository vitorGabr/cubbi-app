export type Inventory = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateInventoryInput = {
  name: string;
  description?: string | null;
};

export type UpdateInventoryInput = {
  name?: string;
  description?: string | null;
};
