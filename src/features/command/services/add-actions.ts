import type { Href } from 'expo-router';

export const ADD_ACTIONS = ['camera', 'gallery', 'environment', 'reminder', 'loan'] as const;

export type AddAction = (typeof ADD_ACTIONS)[number];

export type ItemPickerPurpose = 'reminder' | 'loan';

export type AddActionPlan =
  | { kind: 'navigate'; href: Href }
  | { kind: 'pick-item'; purpose: ItemPickerPurpose };

export function planAddAction(action: AddAction): AddActionPlan {
  switch (action) {
    case 'camera':
    case 'gallery':
      return { kind: 'navigate', href: { pathname: '/nodes/create', params: { start: action } } };
    case 'environment':
      return { kind: 'navigate', href: '/environments/new' };
    case 'reminder':
    case 'loan':
      return { kind: 'pick-item', purpose: action };
  }
}
