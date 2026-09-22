import type { NodeListItem } from '@/features/nodes/types/node.types';

export type DeadlineKind = 'expiry' | 'warranty';

export type EnvironmentValue = {
  environment: NodeListItem;
  totalCents: number;
  pricedItems: number;
};

export type Deadline = {
  node: NodeListItem;
  kind: DeadlineKind;
  date: string;
};

export type InventoryInsights = {
  today: string;
  value: {
    totalCents: number;
    pricedItems: number;
    environments: EnvironmentValue[];
  };
  deadlines: Deadline[];
  outOfStock: NodeListItem[];
  damaged: NodeListItem[];
};
